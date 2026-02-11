import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, HttpClientModule],
  templateUrl: './register.component.html',
  styleUrls: ['./register.component.css']
})
export class RegisterComponent {
  name: string = '';
  email: string = '';
  phone: string = '';
  password: string = '';
  confirmPassword: string = '';
  telegramChatId: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;

  private apiUrl = 'http://127.0.0.1:8000/user/register/';

  constructor(private router: Router, private http: HttpClient) {}

  onSubmit(): void {
    this.errorMessage = '';
    
    // Validation
    if (!this.name || !this.email || !this.phone || !this.password || !this.confirmPassword) {
      this.errorMessage = 'Please fill in all required fields';
      return;
    }

    if (!this.isValidEmail(this.email)) {
      this.errorMessage = 'Please enter a valid email address';
      return;
    }

    if (!this.isValidPhone(this.phone)) {
      this.errorMessage = 'Please enter a valid 10-digit phone number';
      return;
    }

    if (this.password.length < 6) {
      this.errorMessage = 'Password must be at least 6 characters long';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Passwords do not match';
      return;
    }

    this.isLoading = true;

    const registerData = {
      name: this.name,
      email: this.email,
      phone: this.phone,
      password: this.password,
      telegram_chat_id: this.telegramChatId || null
    };

    this.http.post<any>(this.apiUrl, registerData).subscribe({
      next: (response) => {
        console.log('Registration successful!', response);
        
        this.isLoading = false;
        
        // Navigate to login page after successful registration
        this.router.navigate(['/login']);
        // Or show success message
        // alert('Registration successful! Please login.');
      },
      error: (error) => {
        console.error('Registration error:', error);
        this.isLoading = false;
        
        // Handle different error scenarios
        if (error.status === 400) {
          if (error.error?.email) {
            this.errorMessage = 'Email already exists';
          } else if (error.error?.phone) {
            this.errorMessage = 'Phone number already exists';
          } else if (error.error?.message) {
            this.errorMessage = error.error.message;
          } else {
            this.errorMessage = 'Invalid registration data. Please check your inputs.';
          }
        } else if (error.status === 0) {
          this.errorMessage = 'Unable to connect to server. Please check your connection.';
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

  private isValidPhone(phone: string): boolean {
    const phoneRegex = /^[0-9]{10}$/;
    return phoneRegex.test(phone);
  }
}