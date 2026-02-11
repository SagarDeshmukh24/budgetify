// src/app/components/dashboard/dashboard.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';

interface User {
  id?: number;
  name: string;
  email: string;
  phone: string;
  password?: string;
  reset_token?: string;
  telegram_chat_id?: string;
  type: string;
  created_at?: string;
}

interface Customer {
  id?: number;
  name: string;
  email: string;
  phone: string;
  password?: string;
  reset_token?: string;
  telegram_chat_id?: string;
  type: string;
  created_at?: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, HttpClientModule, ReactiveFormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  users: User[] = [];
  customers: Customer[] = [];
  filteredUsers: User[] = [];
  filteredCustomers: Customer[] = [];
  currentUser: User | null = null;
  
  showModal = false;
  showProfileDropdown = false;
  modalMode: 'create' | 'edit' = 'create';
  activeView: 'customers' | 'users' = 'customers';
  
  userForm: FormGroup;
  customerForm: FormGroup;
  
  searchTerm = '';
  isLoading = false;
  errorMessage = '';
  successMessage = '';
  
  selectedUser: User | null = null;
  selectedCustomer: Customer | null = null;

  private userApiUrl = 'http://127.0.0.1:8000/user/';
  private customerApiUrl = 'http://127.0.0.1:8000/customer/';

  constructor(
    private http: HttpClient,
    private router: Router,
    private fb: FormBuilder
  ) {
    this.userForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      password: ['', [Validators.minLength(6)]],
      telegram_chat_id: [''],
      type: ['customer', [Validators.required]]
    });

    this.customerForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^\d{10}$/)]],
      password: ['', [Validators.minLength(6)]],
      telegram_chat_id: [''],
      type: ['free', [Validators.required]]
    });
  }

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadCustomers();
  }

  loadCurrentUser(): void {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      this.currentUser = JSON.parse(userStr);
    }
  }

  switchView(view: 'customers' | 'users'): void {
    this.activeView = view;
    this.searchTerm = '';
    this.errorMessage = '';
    this.successMessage = '';
    
    if (view === 'users' && this.users.length === 0) {
      this.loadUsers();
    } else if (view === 'customers' && this.customers.length === 0) {
      this.loadCustomers();
    }
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<User[]>(this.userApiUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    }).subscribe({
      next: (response) => {
        this.users = response;
        this.filteredUsers = response;
        this.isLoading = false;
        console.log('Users loaded:', this.users);
      },
      error: (error) => {
        console.error('Error loading users:', error);
        this.isLoading = false;
        this.handleError(error, 'Failed to load users');
      }
    });
  }

  loadCustomers(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.http.get<Customer[]>(this.customerApiUrl, {
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    }).subscribe({
      next: (response) => {
        this.customers = response;
        this.filteredCustomers = response;
        this.isLoading = false;
        console.log('Customers loaded:', this.customers);
      },
      error: (error) => {
        console.error('Error loading customers:', error);
        this.isLoading = false;
        this.handleError(error, 'Failed to load customers');
      }
    });
  }

  handleError(error: any, defaultMessage: string): void {
    if (error.status === 401) {
      this.errorMessage = 'Unauthorized. Please login again.';
      setTimeout(() => {
        this.logout();
      }, 2000);
    } else if (error.status === 0) {
      this.errorMessage = 'Unable to connect to server.';
    } else if (error.status === 500) {
      this.errorMessage = 'Server error. Please try again later.';
    } else {
      this.errorMessage = error.error?.error || error.error?.message || defaultMessage;
    }
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchTerm = input.value.toLowerCase();
    
    if (this.activeView === 'users') {
      this.filteredUsers = this.users.filter(user =>
        user.name.toLowerCase().includes(this.searchTerm) ||
        user.email.toLowerCase().includes(this.searchTerm) ||
        user.phone.includes(this.searchTerm) ||
        user.type.toLowerCase().includes(this.searchTerm) ||
        (user.telegram_chat_id && user.telegram_chat_id.toLowerCase().includes(this.searchTerm))
      );
    } else {
      this.filteredCustomers = this.customers.filter(customer =>
        customer.name.toLowerCase().includes(this.searchTerm) ||
        customer.email.toLowerCase().includes(this.searchTerm) ||
        customer.phone.includes(this.searchTerm) ||
        customer.type.toLowerCase().includes(this.searchTerm) ||
        (customer.telegram_chat_id && customer.telegram_chat_id.toLowerCase().includes(this.searchTerm))
      );
    }
  }

  openCreateCustomerModal(): void {
    this.modalMode = 'create';
    this.customerForm.reset({ type: 'free' });
    this.customerForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.customerForm.get('password')?.updateValueAndValidity();
    this.showModal = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  openCreateUserModal(): void {
    this.modalMode = 'create';
    this.userForm.reset({ type: 'customer' });
    this.userForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.userForm.get('password')?.updateValueAndValidity();
    this.showModal = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  openEditUserModal(user: User): void {
    this.modalMode = 'edit';
    this.selectedUser = user;
    this.userForm.patchValue({
      name: user.name,
      email: user.email,
      phone: user.phone,
      telegram_chat_id: user.telegram_chat_id || '',
      type: user.type
    });
    this.userForm.get('password')?.clearValidators();
    this.userForm.get('password')?.updateValueAndValidity();
    this.showModal = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  openEditCustomerModal(customer: Customer): void {
    this.modalMode = 'edit';
    this.selectedCustomer = customer;
    this.customerForm.patchValue({
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      telegram_chat_id: customer.telegram_chat_id || '',
      type: customer.type
    });
    this.customerForm.get('password')?.clearValidators();
    this.customerForm.get('password')?.updateValueAndValidity();
    this.showModal = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  closeModal(): void {
    this.showModal = false;
    this.selectedUser = null;
    this.selectedCustomer = null;
    this.userForm.reset();
    this.customerForm.reset();
  }

  onSubmit(): void {
    if (this.activeView === 'users') {
      this.submitUser();
    } else {
      this.submitCustomer();
    }
  }

  submitUser(): void {
    if (this.userForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const userData = { ...this.userForm.value };
      
      // Remove empty telegram_chat_id
      if (!userData.telegram_chat_id) {
        delete userData.telegram_chat_id;
      }
      
      if (this.modalMode === 'edit' && !userData.password) {
        delete userData.password;
      }

      const url = this.modalMode === 'create' 
        ? this.userApiUrl 
        : `${this.userApiUrl}${this.selectedUser!.id}/`;

      const request = this.modalMode === 'create'
        ? this.http.post<User>(url, userData)
        : this.http.put<User>(url, userData);

      request.subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = `User ${this.modalMode === 'create' ? 'created' : 'updated'} successfully`;
          this.loadUsers();
          setTimeout(() => this.closeModal(), 1500);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error saving user:', error);
          this.errorMessage = error.error?.error || error.error?.message || `Failed to ${this.modalMode} user`;
        }
      });
    } else {
      this.markFormGroupTouched(this.userForm);
    }
  }

  submitCustomer(): void {
    if (this.customerForm.valid) {
      this.isLoading = true;
      this.errorMessage = '';
      this.successMessage = '';

      const customerData = { ...this.customerForm.value };

      // Remove empty telegram_chat_id
      if (!customerData.telegram_chat_id) {
        delete customerData.telegram_chat_id;
      }

      if (this.modalMode === 'edit' && !customerData.password) {
        delete customerData.password;
      }

      const url = this.modalMode === 'create' 
        ? this.customerApiUrl 
        : `${this.customerApiUrl}${this.selectedCustomer!.id}/`;

      const request = this.modalMode === 'create'
        ? this.http.post<Customer>(url, customerData)
        : this.http.put<Customer>(url, customerData);

      request.subscribe({
        next: (response) => {
          this.isLoading = false;
          this.successMessage = `Customer ${this.modalMode === 'create' ? 'created' : 'updated'} successfully`;
          this.loadCustomers();
          setTimeout(() => this.closeModal(), 1500);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error saving customer:', error);
          this.errorMessage = error.error?.error || error.error?.message || `Failed to ${this.modalMode} customer`;
        }
      });
    } else {
      this.markFormGroupTouched(this.customerForm);
    }
  }

  deleteUser(user: User): void {
    if (confirm(`Are you sure you want to delete ${user.name}?`)) {
      this.isLoading = true;
      this.http.delete(`${this.userApiUrl}${user.id}/`).subscribe({
        next: () => {
          this.isLoading = false;
          this.successMessage = 'User deleted successfully';
          this.loadUsers();
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error deleting user:', error);
          this.errorMessage = error.error?.error || 'Failed to delete user';
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
    }
  }

  deleteCustomer(customer: Customer): void {
    if (confirm(`Are you sure you want to delete ${customer.name}?`)) {
      this.isLoading = true;
      this.http.delete(`${this.customerApiUrl}${customer.id}/`).subscribe({
        next: () => {
          this.isLoading = false;
          this.successMessage = 'Customer deleted successfully';
          this.loadCustomers();
          setTimeout(() => this.successMessage = '', 3000);
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error deleting customer:', error);
          this.errorMessage = error.error?.error || 'Failed to delete customer';
          setTimeout(() => this.errorMessage = '', 3000);
        }
      });
    }
  }

  toggleProfileDropdown(): void {
    this.showProfileDropdown = !this.showProfileDropdown;
  }

  refreshData(): void {
    if (this.activeView === 'customers') {
      this.loadCustomers();
    } else {
      this.loadUsers();
    }
  }

  logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('currentUser');
    this.router.navigate(['/login']);
  }

  view_profile(): void {
    this.router.navigate(['/profile']);
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.keys(formGroup.controls).forEach(key => {
      const control = formGroup.get(key);
      control?.markAsTouched();
    });
  }
}