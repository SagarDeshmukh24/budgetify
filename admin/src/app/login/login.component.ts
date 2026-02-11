import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  email: string = '';
  password: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;

  private apiUrl = 'http://127.0.0.1:8000/user/login/';

  constructor(private router: Router, private http: HttpClient) {}

  onSubmit(): void {
    this.errorMessage = '';
    
    // Basic validation
    if (!this.email || !this.password) {
      this.errorMessage = 'Please fill in all fields';
      return;
    }

    if (!this.isValidEmail(this.email)) {
      this.errorMessage = 'Please enter a valid email address';
      return;
    }

    this.isLoading = true;

    const loginData = {
      email: this.email,
      password: this.password
    };

    this.http.post<any>(this.apiUrl, loginData).subscribe({
      next: (response) => {
        console.log('Login successful!', response);
        
        // Store token if your API returns one
        if (response.token) {
          localStorage.setItem('authToken', response.token);
        }
        
        // Store user data if needed
        if (response.user) {
          localStorage.setItem('user', JSON.stringify(response.user));
        }

        this.isLoading = false;
        
        // Navigate to dashboard or home page
        this.router.navigate(['/dashboard']);
        // Or show success message
        // alert('Login successful!');
      },
      error: (error) => {
        console.error('Login error:', error);
        this.isLoading = false;
        
        // Handle different error scenarios
        if (error.status === 401) {
          this.errorMessage = 'Invalid email or password';
        } else if (error.status === 0) {
          this.errorMessage = 'Unable to connect to server. Please check your connection.';
        } else if (error.error?.message) {
          this.errorMessage = error.error.message;
        } else {
          this.errorMessage = 'An error occurred. Please try again later.';
        }
      }
    });
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}