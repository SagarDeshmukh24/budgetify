import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError, finalize, timeout } from 'rxjs/operators';
import { of } from 'rxjs';

// Goal Interface
export interface Goal {
  id?: number;
  goal_id?: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  category: 'savings' | 'investment' | 'purchase' | 'travel' | 'education' | 'health' | 'other';
  targetDate?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  customer?: number;
}

// Category Color Interface
interface CategoryColor {
  bg: string;
  icon: string;
}

@Component({
  selector: 'app-goals',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './goals.html',
  styleUrls: ['./goals.css']
})
export class Goals implements OnInit {
  // API Configuration
  private readonly API_BASE_URL = 'http://127.0.0.1:8000';
  
  // Component State
  goals: Goal[] = [];
  goalForm!: FormGroup;
  showGoalForm = false;
  showUpdateModal = false;
  selectedGoal: Goal | null = null;
  updateAmount: number = 0;
  customerId: number | null = null;
  
  // Loading States
  isLoading = false;
  isCreating = false;
  isUpdating = false;
  isDeleting = false;
  
  // Toast Notification
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';
  
  // Quick Amount Options
  quickAmounts = [100, 500, 1000, 5000];
  
  // Minimum Date (Today)
  minDate: string;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private http: HttpClient
  ) {
    // Set minimum date to today
    const today = new Date();
    this.minDate = today.toISOString().split('T')[0];
  }

  ngOnInit(): void {
    this.loadUserData();
    this.initializeForm();
    this.loadGoals();
  }

  /**
   * Load user data from localStorage
   */
  loadUserData(): void {
    const customerData = localStorage.getItem('customer');
    if (!customerData) {
      console.log('No customer data found, redirecting to login...');
      this.router.navigate(['/']);
      return;
    }

    try {
      const customer = JSON.parse(customerData);
      this.customerId = customer.id;
      console.log('Logged in user ID:', this.customerId);
    } catch (e) {
      console.error('Error parsing customer data:', e);
      this.router.navigate(['/']);
    }
  }

  /**
   * Initialize the goal form with validators
   */
  initializeForm(): void {
    this.goalForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      targetAmount: [null, [Validators.required, Validators.min(1)]],
      currentAmount: [0, [Validators.min(0)]],
      category: ['savings'],
      targetDate: [''],
      description: ['']
    });
  }

  /**
   * Load goals from backend API
   */
  loadGoals(): void {
    if (!this.customerId) {
      console.error('Customer ID not found');
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();
    
    const requestUrl = `${this.API_BASE_URL}/goals/${this.customerId}/`;
    console.log('Loading goals from:', requestUrl);

    this.http.get<any[]>(requestUrl)
      .pipe(
        timeout(10000),
        catchError((error) => {
          console.error('Error loading goals:', error);
          return of([]);
        }),
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {
          console.log('Goals loaded:', response);
          
          // Map backend response to frontend format
          this.goals = response.map((goal: any) => ({
            id: goal.id,
            goal_id: goal.goal_id,
            name: goal.name,
            targetAmount: parseFloat(goal.target_amount),
            currentAmount: parseFloat(goal.current_amount),
            category: goal.category,
            targetDate: goal.target_date,
            description: goal.description,
            createdAt: goal.created_at,
            updatedAt: goal.updated_at,
            customer: goal.customer
          }));
          
          console.log('Loaded', this.goals.length, 'goals');
          this.cdr.detectChanges();
        },
        error: (error) => {
          console.error('Error loading goals:', error);
          this.showToastMessage('Failed to load goals', 'error');
        }
      });
  }

  /**
   * Toggle the goal form visibility
   */
  toggleGoalForm(): void {
    this.showGoalForm = !this.showGoalForm;
    if (!this.showGoalForm) {
      this.goalForm.reset({
        name: '',
        targetAmount: null,
        currentAmount: 0,
        category: 'savings',
        targetDate: '',
        description: ''
      });
    }
    this.cdr.detectChanges();
  }

  /**
   * Create a new goal
   */
  createGoal(): void {
    if (this.goalForm.invalid) {
      Object.keys(this.goalForm.controls).forEach(key => {
        this.goalForm.get(key)?.markAsTouched();
      });
      this.cdr.detectChanges();
      return;
    }

    if (!this.customerId) {
      this.showToastMessage('Customer ID not found', 'error');
      return;
    }

    const formValue = this.goalForm.value;
    
    // Validate current amount doesn't exceed target
    if (formValue.currentAmount > formValue.targetAmount) {
      this.showToastMessage('Current amount cannot exceed target amount', 'error');
      return;
    }

    this.isCreating = true;
    this.cdr.detectChanges();

    const goalData = {
      name: formValue.name,
      target_amount: formValue.targetAmount,
      current_amount: formValue.currentAmount || 0,
      category: formValue.category,
      target_date: formValue.targetDate || null,
      description: formValue.description || '',
      customer: this.customerId
    };

    console.log('Creating goal:', goalData);

    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    this.http.post(`${this.API_BASE_URL}/goals/${this.customerId}/`, goalData, { headers })
      .pipe(
        timeout(10000),
        catchError((error) => {
          console.error('Error creating goal:', error);
          throw error;
        }),
        finalize(() => {
          this.isCreating = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response) => {
          console.log('Goal created successfully:', response);
          this.showToastMessage('Goal created successfully!', 'success');
          
          this.goalForm.reset({
            name: '',
            targetAmount: null,
            currentAmount: 0,
            category: 'savings',
            targetDate: '',
            description: ''
          });
          
          this.showGoalForm = false;
          this.loadGoals(); // Reload goals
        },
        error: (error) => {
          console.error('Error creating goal:', error);
          
          if (error.status === 0) {
            this.showToastMessage('Cannot connect to server', 'error');
          } else {
            this.showToastMessage('Failed to create goal', 'error');
          }
        }
      });
  }

  /**
   * Open update modal for a goal
   */
  openUpdateModal(goal: Goal): void {
    this.selectedGoal = { ...goal };
    this.updateAmount = 0;
    this.showUpdateModal = true;
    this.cdr.detectChanges();
  }

  /**
   * Close update modal
   */
  closeUpdateModal(): void {
    this.showUpdateModal = false;
    this.selectedGoal = null;
    this.updateAmount = 0;
    this.cdr.detectChanges();
  }

  /**
   * Update goal progress
   */
  updateGoalProgress(): void {
    if (!this.selectedGoal || !this.updateAmount || this.updateAmount <= 0) {
      this.showToastMessage('Please enter a valid amount', 'error');
      return;
    }

    if (!this.customerId) {
      this.showToastMessage('Customer ID not found', 'error');
      return;
    }

    const newAmount = this.selectedGoal.currentAmount + this.updateAmount;

    if (newAmount > this.selectedGoal.targetAmount) {
      this.showToastMessage('Amount exceeds target goal', 'error');
      return;
    }

    this.isUpdating = true;
    this.cdr.detectChanges();

    const updateData = {
      amount: this.updateAmount
    };

    const headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    this.http.post(
      `${this.API_BASE_URL}/goals/${this.customerId}/${this.selectedGoal.id}/add-progress/`,
      updateData,
      { headers }
    )
      .pipe(
        timeout(10000),
        catchError((error) => {
          console.error('Error updating goal:', error);
          throw error;
        }),
        finalize(() => {
          this.isUpdating = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (response: any) => {
          console.log('Goal updated successfully:', response);
          
          if (newAmount >= this.selectedGoal!.targetAmount) {
            this.showToastMessage('🎉 Congratulations! Goal achieved!', 'success');
          } else {
            this.showToastMessage('Goal progress updated successfully!', 'success');
          }
          
          this.closeUpdateModal();
          this.loadGoals(); // Reload goals
        },
        error: (error) => {
          console.error('Error updating goal:', error);
          
          if (error.status === 0) {
            this.showToastMessage('Cannot connect to server', 'error');
          } else {
            this.showToastMessage('Failed to update goal', 'error');
          }
        }
      });
  }

  /**
   * Edit a goal
   */
  editGoal(goal: Goal): void {
    // Implement edit functionality
    this.showToastMessage('Edit feature coming soon!', 'success');
  }

  /**
   * Delete a goal
   */
  deleteGoal(goalId: number | undefined): void {
    if (!goalId) {
      this.showToastMessage('Invalid goal ID', 'error');
      return;
    }

    if (!confirm('Are you sure you want to delete this goal?')) {
      return;
    }

    if (!this.customerId) {
      this.showToastMessage('Customer ID not found', 'error');
      return;
    }

    this.isDeleting = true;
    this.cdr.detectChanges();

    this.http.delete(`${this.API_BASE_URL}/goals/${this.customerId}/${goalId}/`)
      .pipe(
        timeout(10000),
        catchError((error) => {
          console.error('Error deleting goal:', error);
          throw error;
        }),
        finalize(() => {
          this.isDeleting = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: () => {
          console.log('Goal deleted successfully');
          this.showToastMessage('Goal deleted successfully', 'success');
          this.loadGoals(); // Reload goals
        },
        error: (error) => {
          console.error('Error deleting goal:', error);
          
          if (error.status === 0) {
            this.showToastMessage('Cannot connect to server', 'error');
          } else {
            this.showToastMessage('Failed to delete goal', 'error');
          }
        }
      });
  }

  /**
   * Calculate goal progress percentage
   */
  getGoalProgress(goal: Goal): number {
    if (!goal || !goal.targetAmount) return 0;
    const progress = (goal.currentAmount / goal.targetAmount) * 100;
    return Math.min(Math.round(progress), 100);
  }

  /**
   * Get progress color based on percentage
   */
  getProgressColor(goal: Goal): string {
    const progress = this.getGoalProgress(goal);
    if (progress >= 100) return '#10b981'; // Green - Completed
    if (progress >= 75) return '#2dd4bf';  // Teal - Almost there
    if (progress >= 50) return '#3b82f6';  // Blue - Halfway
    if (progress >= 25) return '#f59e0b';  // Orange - Getting started
    return '#ef4444'; // Red - Just started
  }

  /**
   * Get category icon
   */
  getCategoryIcon(category: string): string {
    const icons: { [key: string]: string } = {
      'savings': 'fa-piggy-bank',
      'investment': 'fa-chart-line',
      'purchase': 'fa-shopping-cart',
      'travel': 'fa-plane',
      'education': 'fa-graduation-cap',
      'health': 'fa-heartbeat',
      'other': 'fa-star'
    };
    return icons[category] || 'fa-bullseye';
  }

  /**
   * Get category colors
   */
  getCategoryColor(category: string): CategoryColor {
    const colors: { [key: string]: CategoryColor } = {
      'savings': { bg: '#d1fae5', icon: '#10b981' },
      'investment': { bg: '#dbeafe', icon: '#3b82f6' },
      'purchase': { bg: '#fef3c7', icon: '#f59e0b' },
      'travel': { bg: '#e0e7ff', icon: '#6366f1' },
      'education': { bg: '#fce7f3', icon: '#ec4899' },
      'health': { bg: '#fed7aa', icon: '#ea580c' },
      'other': { bg: '#f3e8ff', icon: '#a855f7' }
    };
    return colors[category] || { bg: '#e2e8f0', icon: '#64748b' };
  }

  /**
   * Get days remaining until target date
   */
  getDaysRemaining(targetDate?: string): string {
    if (!targetDate) return 'No deadline';

    const today = new Date();
    const target = new Date(targetDate);
    const diffTime = target.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return 'Overdue';
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return '1 day left';
    if (diffDays <= 30) return `${diffDays} days left`;

    const months = Math.floor(diffDays / 30);
    if (months === 1) return '1 month left';
    return `${months} months left`;
  }

  /**
   * Get count of completed goals
   */
  getCompletedGoalsCount(): number {
    return this.goals.filter(g => this.getGoalProgress(g) >= 100).length;
  }

  /**
   * Get count of active goals
   */
  getActiveGoalsCount(): number {
    return this.goals.filter(g => this.getGoalProgress(g) < 100).length;
  }

  /**
   * Get total amount saved across all goals
   */
  getTotalSaved(): number {
    return this.goals.reduce((sum, goal) => sum + goal.currentAmount, 0);
  }

  /**
   * Show toast notification
   */
  showToastMessage(message: string, type: 'success' | 'error'): void {
    this.toastMessage = message;
    this.toastType = type;
    this.showToast = true;
    this.cdr.detectChanges();

    setTimeout(() => {
      this.showToast = false;
      this.cdr.detectChanges();
    }, 3000);
  }

  /**
   * Navigate back to dashboard
   */
  goToDashboard(): void {
    this.router.navigate(['/dashboard']);
  }
}