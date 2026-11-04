import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { catchError, EMPTY } from 'rxjs';
import { AuthService } from '../../core/service/auth.service';

@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, RouterLink],
  selector: 'app-login',
  styleUrl: './login.component.scss',
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  public readonly hide = signal(true);
  public readonly onError = signal(false);

  public form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  protected toggleHide(): void {
    this.hide.update(value => !value);
  }

  public onSubmit(): void {
    this.onError.set(false);
    if (this.form.invalid) {
      this.onError.set(true);
      return;
    }
    this.authService.login(this.form.getRawValue()).pipe(
      catchError(() => {
        this.onError.set(true);
        return EMPTY;
      })
    ).subscribe({
      next: () => {
        const returnUrl = this.returnUrl();
        if (this.isSafeInternalUrl(returnUrl)) {
          this.router.navigateByUrl(returnUrl);
        } else {
          this.router.navigate(['/']);
        }
      }
    });
  }

  private returnUrl(): string | null {
    return this.router.parseUrl(this.router.url).queryParams['returnUrl'] ?? null;
  }

  private isSafeInternalUrl(url: string | null): url is string {
    return !!url
      && url.startsWith('/')
      && !url.startsWith('//')
      && url !== '/'
      && url !== '/login'
      && url !== '/signup';
  }
}
