import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AuthService } from '../../core/service/auth.service';
import { UserNavbarComponent } from '../user-navbar/user-navbar.component';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss',
  imports: [UserNavbarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavbarComponent {
  private authService = inject(AuthService);

  protected readonly isLoggedIn = this.authService.isLoggedIn;
}
