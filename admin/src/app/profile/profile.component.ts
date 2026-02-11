import { Component, OnInit } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { CommonModule } from '@angular/common';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: string;
}

interface MessageState {
  text: string;
  type: 'success' | 'error' | '';
  show: boolean;
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {
  customer: Customer | null = null;
  profileImageSrc: string | null = null;
  selectedFileName: string = '';
  uploadButtonDisabled: boolean = true;
  message: MessageState = { text: '', type: '', show: false };
  
  private selectedFile: File | null = null;
  private readonly API_BASE_URL = 'http://127.0.0.1:8000';

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    this.loadCustomerData();
  }

  private loadCustomerData(): void {
    try {
      // In Angular, use a service to manage customer data instead of localStorage
      // For now, keeping the localStorage logic for compatibility
      const customerData = localStorage.getItem('user');
      if (customerData) {
        this.customer = JSON.parse(customerData);
        if (this.customer?.id) {
          this.fetchExistingImage(this.customer.id);
        }
      } else {
        this.showMessage('Customer data not found. Please log in again.', 'error');
      }
    } catch (error) {
      console.error('Error parsing customer data:', error);
      this.showMessage('Error loading customer data.', 'error');
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (file && file.type.startsWith('image/')) {
      this.selectedFile = file;
      this.selectedFileName = `Selected: ${file.name}`;
      this.uploadButtonDisabled = false;
    } else {
      this.selectedFile = null;
      this.selectedFileName = '';
      this.uploadButtonDisabled = true;
      if (file) {
        this.showMessage('Please select a valid image file.', 'error');
      }
    }
  }

  triggerFileInput(): void {
    const fileInput = document.getElementById('image-file') as HTMLInputElement;
    fileInput?.click();
  }

  onSubmit(): void {
    if (!this.selectedFile || !this.customer?.id) {
      return;
    }

    this.convertToBase64(this.selectedFile).then(base64Image => {
      const headers = new HttpHeaders({
        'Content-Type': 'application/json'
      });

      this.http.post(
        `${this.API_BASE_URL}/customer/${this.customer!.id}/image-upload/`,
        { profile_image_base64: base64Image },
        { headers }
      ).subscribe({
        next: (data: any) => {
          if (data.success) {
            this.showMessage('Profile image updated successfully!', 'success');
            this.profileImageSrc = base64Image;
            this.selectedFileName = '';
            this.uploadButtonDisabled = true;
            this.selectedFile = null;
            
            // Reset file input
            const fileInput = document.getElementById('image-file') as HTMLInputElement;
            if (fileInput) {
              fileInput.value = '';
            }
          } else {
            this.showMessage('Failed to upload image. Please try again.', 'error');
          }
        },
        error: (error) => {
          console.error('Error:', error);
          this.showMessage('Failed to upload image. Please try again.', 'error');
        }
      });
    });
  }

  private convertToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result as string);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  private fetchExistingImage(customerId: string): void {
    this.http.get(`${this.API_BASE_URL}/customer/${customerId}/image-upload/`)
      .subscribe({
        next: (data: any) => {
          if (data.profile_image_base64) {
            this.profileImageSrc = data.profile_image_base64;
          }
        },
        error: (error) => {
          console.error('Error fetching existing image:', error);
        }
      });
  }

  private showMessage(text: string, type: 'success' | 'error'): void {
    this.message = { text, type, show: true };
    
    setTimeout(() => {
      this.message.show = false;
    }, 5000);
  }
}