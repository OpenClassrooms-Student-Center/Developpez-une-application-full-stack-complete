#!/usr/bin/env bash
#
# Baseline Lighthouse multi-pages (mobile + desktop, médiane de N runs).
#
# Prérequis :
#   - build de production servi sur http://localhost:4200
#       npx serve -s dist/front/browser/ -l 4200
#   - backend sur http://localhost:8080 avec les données de test
#       npm run e2e:db:init
#   - Chrome (CHROME_PATH, cache Puppeteer, ou chrome/chromium dans le PATH)
#   - chrome-remote-interface (fourni par front/node_modules)
#
# Usage :
#   ./scripts/lh-baseline.sh                # 3 runs, mobile + desktop
#   RUNS=1 ./scripts/lh-baseline.sh         # passe rapide de validation
#   OUT=/tmp/mes-rapports ./scripts/lh-baseline.sh
#
# Sortie : un JSON Lighthouse par page / device / run, plus un tableau
# récapitulatif (médianes) en fin d'exécution. Les rapports vont par défaut
# dans perf/rapports/lighthouse/ (répertoire ignoré par git).
#
# Pages auditées :
#   anonymes  : /, /login, /signup
#   protégées : /topics, /posts, /posts/new, /posts/:id, /profile
#
set -u

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$FRONT_DIR/.." && pwd)"

# Depuis front/ : npx et chrome-remote-interface sont résolus dans node_modules
cd "$FRONT_DIR" || exit 1

APP_URL="${APP_URL:-http://localhost:4200}"
API_URL="${API_URL:-http://localhost:8080/api}"
OUT="${OUT:-$REPO_ROOT/perf/rapports/lighthouse}"
RUNS="${RUNS:-3}"
CDP_PORT="${CDP_PORT:-9445}"
POST_ID="${POST_ID:-1}"
LH_ARGS=(--only-categories=performance,accessibility,best-practices,seo)

# Identifiants de test (surchargables)
E2E_EMAIL="${E2E_EMAIL:-e2e@mdd.test}"
E2E_PASSWORD="${E2E_PASSWORD:-E2ePassword1!}"

mkdir -p "$OUT"

# --- Chrome ---------------------------------------------------------------
find_chrome() {
  if [ -n "${CHROME_PATH:-}" ]; then
    printf '%s\n' "$CHROME_PATH"
    return 0
  fi
  local candidate
  candidate="$(find "$HOME/.cache/puppeteer/chrome" -maxdepth 4 -type f \
    -name chrome -perm -u+x 2>/dev/null | sort -V | tail -1)"
  if [ -n "$candidate" ]; then
    printf '%s\n' "$candidate"
    return 0
  fi
  for candidate in google-chrome google-chrome-stable chromium chromium-browser; do
    if command -v "$candidate" >/dev/null 2>&1; then
      command -v "$candidate"
      return 0
    fi
  done
  return 1
}

CHROME="$(find_chrome)" || {
  echo "ERREUR : Chrome introuvable. Définis CHROME_PATH." >&2
  exit 1
}

# --- Vérifications --------------------------------------------------------
if ! curl -sf -o /dev/null "$APP_URL/"; then
  echo "ERREUR : $APP_URL ne répond pas. Lance 'npx serve -s dist/front/browser/ -l 4200'." >&2
  exit 1
fi

# 401 sans token est normal : on vérifie seulement que le backend répond
if ! curl -s -o /dev/null "$API_URL/topics"; then
  echo "ERREUR : $API_URL ne répond pas. Vérifie le backend sur :8080." >&2
  exit 1
fi

TOKEN="$(curl -s -X POST "$API_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"$E2E_EMAIL\",\"password\":\"$E2E_PASSWORD\"}" \
  | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"

if [ -z "$TOKEN" ]; then
  echo "ERREUR : impossible d'obtenir un token pour $E2E_EMAIL." >&2
  exit 1
fi

if ! node -e "require.resolve('chrome-remote-interface')" >/dev/null 2>&1; then
  echo "ERREUR : chrome-remote-interface introuvable (cd front && npm ci)." >&2
  exit 1
fi

if ! curl -sf -o /dev/null "$API_URL/posts/$POST_ID" \
  -H "Authorization: Bearer $TOKEN"; then
  echo "ERREUR : l'article $POST_ID n'existe pas côté API." >&2
  echo "         Lance 'npm run e2e:db:init' ou passe POST_ID=<id valide>." >&2
  exit 1
fi

# --- Chrome de travail réutilisé entre les runs ---------------------------
PROFILE="$(mktemp -d "${TMPDIR:-/tmp}/lh-profile.XXXXXX")"
CHROME_LOG="${TMPDIR:-/tmp}/lh-chrome.log"

cleanup() {
  local pid
  pid="$(ss -ltnp 2>/dev/null | grep -oP ":$CDP_PORT\b.*pid=\K[0-9]+" | head -1)"
  if [ -n "${pid:-}" ]; then
    kill "$pid" 2>/dev/null
    # Laisse Chrome libérer son profil avant suppression
    for _ in 1 2 3 4 5; do
      kill -0 "$pid" 2>/dev/null || break
      sleep 0.5
    done
  fi
  if [ -n "${PROFILE:-}" ]; then
    for _ in 1 2 3 4 5; do
      rm -rf "$PROFILE" 2>/dev/null && break
      sleep 0.5
    done
  fi
}
trap cleanup EXIT INT TERM

# Un Chrome résiduel sur le port fausserait la mesure
OLD_PID="$(ss -ltnp 2>/dev/null | grep -oP ":$CDP_PORT\b.*pid=\K[0-9]+" | head -1)"
[ -n "${OLD_PID:-}" ] && kill "$OLD_PID" 2>/dev/null && sleep 1

nohup "$CHROME" --headless=new --no-sandbox --disable-gpu \
  --remote-debugging-port="$CDP_PORT" --user-data-dir="$PROFILE" about:blank \
  >"$CHROME_LOG" 2>&1 &
sleep 6

if ! curl -sf "http://127.0.0.1:$CDP_PORT/json/version" >/dev/null; then
  echo "ERREUR : Chrome n'écoute pas sur :$CDP_PORT (voir $CHROME_LOG)." >&2
  exit 1
fi

# --- Exécution ------------------------------------------------------------
run() { # $1 url  $2 device  $3 sortie  $4 keep-storage
  local extra=()
  [ "$2" = "desktop" ] && extra+=(--preset=desktop)
  [ "${4:-}" = "keep" ] && extra+=(--disable-storage-reset)

  timeout 180 npx --yes lighthouse "$1" --port="$CDP_PORT" \
    "${LH_ARGS[@]}" --output=json --output-path="$3" --quiet \
    "${extra[@]}" >/dev/null 2>&1

  printf '  %-36s %s\n' "$(basename "$3")" \
    "$( [ -s "$3" ] && echo ok || echo ECHEC )"
}

campaign() { # $1 scope  $2 path  $3 nom  $4 keep-storage
  local i dev
  for i in $(seq 1 "$RUNS"); do
    for dev in mobile desktop; do
      echo "run $i / $3 / $dev"
      run "$APP_URL$2" "$dev" "$OUT/$1-$3-$dev-$i.json" "${4:-}"
    done
  done
}

# Phase A : pages anonymes (avant injection du token)
campaign anon "/" home
campaign anon "/login" login
campaign anon "/signup" signup

# Phase B : injection du token dans le profil du navigateur de travail
echo "=== Injection du token dans le navigateur de travail ==="
TOKEN="$TOKEN" CDP_PORT="$CDP_PORT" APP_URL="$APP_URL" node <<'EOF'
const CDP = require('chrome-remote-interface');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const client = await CDP({ port: Number(process.env.CDP_PORT) });
  const { Page, Runtime } = client;
  await Promise.all([Page.enable(), Runtime.enable()]);
  await Page.navigate({ url: process.env.APP_URL + '/' });
  await sleep(2500);
  await Runtime.evaluate({
    expression: `localStorage.setItem('mdd_token', ${JSON.stringify(process.env.TOKEN)})`,
  });
  await client.close();
  console.log('  ok');
})().catch((e) => {
  console.error('  ECHEC', e.message);
  process.exit(1);
});
EOF

# Phase C : pages protégées (token conservé entre les runs)
campaign auth "/topics" topics keep
campaign auth "/posts" posts keep
campaign auth "/posts/new" posts-new keep
campaign auth "/posts/$POST_ID" post-detail keep
campaign auth "/profile" profile keep

# --- Récapitulatif --------------------------------------------------------
echo
echo "=== Médianes ($RUNS run(s) par page et par device) ==="
REPORTS_DIR="$OUT" node <<'EOF'
const fs = require('fs');
const path = require('path');
const dir = process.env.REPORTS_DIR;
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));

if (!files.length) {
  console.log('  aucun rapport');
  process.exit(0);
}

const median = (values) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

const groups = new Map();
for (const file of files) {
  const report = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  const parts = file.replace(/\.json$/, '').split('-');
  const device = parts[parts.length - 2];
  const page = parts.slice(1, -2).join('-');
  const key = `${page}|${device}`;
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(report);
}

const seconds = (v) => (v == null ? '-' : (v / 1000).toFixed(2) + 's');
const millis = (v) => (v == null ? '-' : Math.round(v) + 'ms');
const score = (report, id) => report.categories[id]?.score ?? null;
const metric = (report, id) => report.audits[id]?.numericValue ?? null;

console.log('page         device   n   perf  a11y   BP  SEO    FCP    LCP    TBT    CLS');
for (const key of [...groups.keys()].sort()) {
  const [page, device] = key.split('|');
  const reports = groups.get(key);
  const pct = (id) => median(reports.map((r) => score(r, id)).filter((v) => v != null)) * 100;
  console.log(
    page.padEnd(12),
    device.padEnd(7),
    String(reports.length).padEnd(2),
    String(Math.round(pct('performance'))).padStart(5),
    String(Math.round(pct('accessibility'))).padStart(5),
    String(Math.round(pct('best-practices'))).padStart(4),
    String(Math.round(pct('seo'))).padStart(4),
    seconds(median(reports.map((r) => metric(r, 'first-contentful-paint')).filter((v) => v != null))).padStart(6),
    seconds(median(reports.map((r) => metric(r, 'largest-contentful-paint')).filter((v) => v != null))).padStart(6),
    millis(median(reports.map((r) => metric(r, 'total-blocking-time')).filter((v) => v != null))).padStart(6),
    median(reports.map((r) => metric(r, 'cumulative-layout-shift')).filter((v) => v != null)).toFixed(3).padStart(6)
  );
}

const urls = [...new Set(files.map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).finalDisplayedUrl))];
console.log('\nURLs finales : ' + urls.sort().join('  '));
EOF

echo
echo "=== Terminé : $(find "$OUT" -maxdepth 1 -name '*.json' | wc -l) rapports dans $OUT ==="
