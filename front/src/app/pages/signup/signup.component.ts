import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { catchError, EMPTY } from 'rxjs';
import { AuthService } from '../../core/service/auth.service';
import { passwordStrengthValidator } from '../../core/validators/password-strength.validator';

@Component({
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule, RouterLink],
  selector: 'app-signup',
  styleUrl: './signup.component.scss',
  templateUrl: './signup.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SignupComponent {
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  public readonly hide = signal(true);
  public readonly onError = signal(false);

  public form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    username: ['', [Validators.required]],
    password: ['', [Validators.required, passwordStrengthValidator()]]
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
    this.authService.register(this.form.getRawValue()).pipe(
      catchError(() => {
        this.onError.set(true);
        return EMPTY;
      })
    ).subscribe({
      next: () => this.router.navigate(['/'])
    });
  }
}
