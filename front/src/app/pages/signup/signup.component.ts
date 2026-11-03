import { ChangeDetectorRef, Component, inject } from '@angular/core';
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
})
export class SignupComponent {
  private formBuilder = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  public hide = true;
  public onError = false;

  public form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    username: ['', [Validators.required]],
    password: ['', [Validators.required, passwordStrengthValidator()]]
  });

  public onSubmit(): void {
    this.onError = false;
    if (this.form.invalid) {
      this.onError = true;
      this.cdr.detectChanges();
      return;
    }
    this.authService.register(this.form.getRawValue()).pipe(
      catchError(() => {
        this.onError = true;
        this.cdr.detectChanges();
        return EMPTY;
      })
    ).subscribe({
      next: () => this.router.navigate(['/'])
    });
  }
}
