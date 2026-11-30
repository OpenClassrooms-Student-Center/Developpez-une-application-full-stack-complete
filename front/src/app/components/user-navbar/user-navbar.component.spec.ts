import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/service/auth.service';
import { UserNavbarComponent } from './user-navbar.component';

describe('UserNavbarComponent', () => {
  let fixture: ComponentFixture<UserNavbarComponent>;
  let router: Router;

  const authServiceMock = { logout: vi.fn() };
  const viewport$ = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} });
  const breakpointObserverMock = { observe: vi.fn(() => viewport$.asObservable()) };

  const setViewport = (matches: boolean): void => {
    viewport$.next({ matches, breakpoints: {} });
    TestBed.flushEffects();
    fixture.detectChanges();
  };

  const query = <T extends Element>(selector: string): T | null =>
    fixture.nativeElement.querySelector(selector) as T | null;

  beforeEach(async () => {
    vi.clearAllMocks();
    viewport$.next({ matches: false, breakpoints: {} });

    await TestBed.configureTestingModule({
      imports: [UserNavbarComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authServiceMock },
        { provide: BreakpointObserver, useValue: breakpointObserverMock }
      ]
    })
      .compileComponents();

    fixture = TestBed.createComponent(UserNavbarComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('on desktop', () => {
    it('should display the navigation links and no mobile menu button', () => {
      const text = fixture.nativeElement.textContent as string;

      expect(text).toContain('Articles');
      expect(text).toContain('Thèmes');
      expect(text).toContain('Se déconnecter');
      expect(query('[data-cy="navbar-menu"]')).toBeNull();
      expect(query('[data-cy="navbar-drawer"]')).toBeNull();
    });
  });

  describe('on mobile', () => {
    beforeEach(() => setViewport(true));

    it('should display the menu button instead of the inline links', () => {
      const menuButton = query<HTMLButtonElement>('[data-cy="navbar-menu"]');

      expect(menuButton).not.toBeNull();
      expect(menuButton?.getAttribute('aria-expanded')).toBe('false');
      expect(menuButton?.getAttribute('aria-label')).toBe('Ouvrir le menu');

      const text = fixture.nativeElement.textContent as string;
      expect(text).not.toContain('Articles');
      expect(query('[data-cy="navbar-drawer"]')).toBeNull();
    });

    it('should open and close the drawer when the menu button is clicked', () => {
      const menuButton = query<HTMLButtonElement>('[data-cy="navbar-menu"]')!;

      menuButton.click();
      fixture.detectChanges();

      expect(query('[data-cy="navbar-drawer"]')).not.toBeNull();
      expect(menuButton.getAttribute('aria-expanded')).toBe('true');
      expect(menuButton.getAttribute('aria-label')).toBe('Fermer le menu');

      menuButton.click();
      fixture.detectChanges();

      expect(query('[data-cy="navbar-drawer"]')).toBeNull();
      expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    });

    it('should close the drawer when the backdrop is clicked', () => {
      query<HTMLButtonElement>('[data-cy="navbar-menu"]')?.click();
      fixture.detectChanges();

      query<HTMLButtonElement>('.mobile-menu-backdrop')?.click();
      fixture.detectChanges();

      expect(query('[data-cy="navbar-drawer"]')).toBeNull();
    });

    it('should close the drawer when Escape is pressed', () => {
      query<HTMLButtonElement>('[data-cy="navbar-menu"]')?.click();
      fixture.detectChanges();
      expect(query('[data-cy="navbar-drawer"]')).not.toBeNull();

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();

      expect(query('[data-cy="navbar-drawer"]')).toBeNull();
    });

    it('should close the drawer when a drawer link is clicked', () => {
      query<HTMLButtonElement>('[data-cy="navbar-menu"]')?.click();
      fixture.detectChanges();

      query<HTMLAnchorElement>('[data-cy="navbar-drawer"] [data-cy="nav-posts"]')?.click();
      fixture.detectChanges();

      expect(query('[data-cy="navbar-drawer"]')).toBeNull();
    });

    it('should log out, close the drawer and navigate home', () => {
      query<HTMLButtonElement>('[data-cy="navbar-menu"]')?.click();
      fixture.detectChanges();

      query<HTMLButtonElement>('[data-cy="navbar-drawer"] [data-cy="logout"]')?.click();
      fixture.detectChanges();

      expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
      expect(router.navigate).toHaveBeenCalledWith(['/']);
      expect(query('[data-cy="navbar-drawer"]')).toBeNull();
    });
  });

  it('should close an open drawer when switching to desktop', () => {
    setViewport(true);
    query<HTMLButtonElement>('[data-cy="navbar-menu"]')?.click();
    fixture.detectChanges();
    expect(query('[data-cy="navbar-drawer"]')).not.toBeNull();

    setViewport(false);

    expect(query('[data-cy="navbar-drawer"]')).toBeNull();
    expect(query('[data-cy="navbar-menu"]')).toBeNull();
  });
});
