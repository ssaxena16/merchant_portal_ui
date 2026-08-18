import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  password = '';
  loading = false;
  errorMessage = '';

  login(): void {
    this.errorMessage = '';

    if (!this.username || !this.password) {
      this.errorMessage = 'Username and password are required.';
      return;
    }

    this.loading = true;

    this.authService.login({
      username: this.username,
      password: this.password
    }).subscribe({
      next: response => {
        this.loading = false;

        if (!response.authenticated) {
          this.errorMessage =
            response.message ?? 'Authentication failed.';
          return;
        }

        // Login is successful. Start OAuth Authorization Code flow.
        this.authService.startAuthorization();
      },
      error: error => {
        this.loading = false;
        this.errorMessage =
          error?.error?.message ??
          'Unable to authenticate. Please check your credentials.';
      }
    });
  }
}
