import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './oauth-callback.component.html',
  styleUrl: './oauth-callback.component.css'
})
export class OAuthCallbackComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    const code = this.route.snapshot.queryParamMap.get('code');
    const state = this.route.snapshot.queryParamMap.get('state');
    const oauthError = this.route.snapshot.queryParamMap.get('error');

    if (oauthError) {
      this.loading = false;
      this.errorMessage =
        this.route.snapshot.queryParamMap.get('error_description') ??
        oauthError;
      return;
    }

    if (!code || !state) {
      this.loading = false;
      this.errorMessage =
        'Authorization code or state was not returned.';
      return;
    }

    try {
      this.authService.exchangeCode(code, state).subscribe({
        next: () => {
          this.loading = false;
          this.router.navigateByUrl('/dashboard');
        },
        error: error => {
          this.loading = false;
          this.errorMessage =
            error?.error?.error_description ??
            error?.error?.message ??
            'Unable to exchange authorization code for token.';
        }
      });
    } catch (error) {
      this.loading = false;
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'OAuth callback failed.';
    }
  }
}
