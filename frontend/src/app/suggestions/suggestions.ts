import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { BehaviorSubject, Observable } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { of } from 'rxjs';

interface Transaction {
  credit_amt: number;
  debit_amt: number;
  expense_type?: string;
  date?: string;
  created_at?: string;
  description?: string;
}

interface Stats {
  total: number;
  deposit: number;
  expense: number;
}

interface CategoryBreakdown {
  name: string;
  amount: number;
  count: number;
  percentage: number;
}

interface AISuggestion {
  title: string;
  description: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  potentialSavings?: number;
  actionSteps?: string;
}

interface BudgetRecommendation {
  category: string;
  percentage: number;
  amount: number;
}

interface FinancialGoal {
  type: string;
  title: string;
  description: string;
  targetAmount?: number;
  timeframe?: string;
}

interface AISuggestionsResponse {
  summary: string;
  suggestions: AISuggestion[];
  budgetRecommendations?: BudgetRecommendation[];
  keyInsights?: string[];
  goals?: FinancialGoal[];
}

interface Customer {
  id: number;
  name: string;
  type: string;
  email?: string;
}

interface DashboardData {
  transactions: Transaction[];
  stats: Stats;
  userName: string;
  loading: boolean;
  hasPremiumAccess: boolean;
  accountType: string;
  aiSuggestions: AISuggestionsResponse | null;
  error: string | null;
}

@Component({
  selector: 'app-suggestions',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './suggestions.html',
  styleUrls: ['./suggestions.css']
})
export class Suggestions implements OnInit {
  private readonly API_BASE_URL = 'http://127.0.0.1:8000';
  
  private dataSubject = new BehaviorSubject<DashboardData>({
    transactions: [],
    stats: { total: 0, deposit: 0, expense: 0 },
    userName: 'User',
    loading: true,
    hasPremiumAccess: false,
    accountType: 'free',
    aiSuggestions: null,
    error: null
  });
  
  data$: Observable<DashboardData> = this.dataSubject.asObservable();
  customerId: number | null = null;

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadUserData();
  }

  loadUserData(): void {
    const customerData = localStorage.getItem('customer');
    console.log('Customer data:', customerData);
    
    if (!customerData) {
      this.router.navigate(['/']);
      return;
    }

    try {
      const customer: Customer = JSON.parse(customerData);
      this.customerId = customer.id;
      
      const hasPremiumAccess = customer.type.toLowerCase() !== 'free';
      
      console.log('Customer type:', customer.type);
      console.log('Has premium access:', hasPremiumAccess);
      
      this.dataSubject.next({
        ...this.dataSubject.value,
        userName: customer.name || 'User',
        hasPremiumAccess: hasPremiumAccess,
        accountType: customer.type || 'free'
      });
      
      if (hasPremiumAccess) {
        this.loadTransactions();
      } else {
        this.dataSubject.next({
          ...this.dataSubject.value,
          loading: false
        });
      }
    } catch (e) {
      console.error('Error:', e);
      this.router.navigate(['/']);
    }
  }

  loadTransactions(): void {
    if (!this.customerId) {
      this.dataSubject.next({
        ...this.dataSubject.value,
        loading: false
      });
      return;
    }

    console.log('Fetching transactions...');
    
    this.http.get<Transaction[]>(`${this.API_BASE_URL}/transactions/${this.customerId}/`)
      .pipe(
        tap(transactions => console.log('Transactions received:', transactions)),
        map(transactions => {
          const stats = this.calculateStats(transactions);
          
          return {
            transactions,
            stats,
            userName: this.dataSubject.value.userName,
            hasPremiumAccess: this.dataSubject.value.hasPremiumAccess,
            accountType: this.dataSubject.value.accountType,
            loading: true,
            aiSuggestions: null,
            error: null
          };
        }),
        catchError(error => {
          console.error('Error loading transactions:', error);
          return of({
            ...this.dataSubject.value,
            loading: false,
            error: 'Failed to load transactions. Please try again.'
          });
        })
      )
      .subscribe(data => {
        console.log('Updating data:', data);
        this.dataSubject.next(data);
        
        if (data.transactions.length > 0) {
          this.generateAISuggestions(data.transactions, data.stats);
        } else {
          this.dataSubject.next({
            ...data,
            loading: false,
            error: null
          });
        }
      });
  }

  async generateAISuggestions(transactions: Transaction[], stats: Stats): Promise<void> {
    try {
      const financialData = this.prepareFinancialData(transactions, stats);
      
      console.log('Generating AI suggestions with data:', financialData);
      
      // Call backend API for AI suggestions using Groq
      const aiResponse = await this.http.post<AISuggestionsResponse>(
        `${this.API_BASE_URL}/api/generate-suggestions/`,
        financialData
      ).toPromise();
      
      console.log('AI Response:', aiResponse);
      
      // Handle undefined response
      if (!aiResponse) {
        throw new Error('No response from AI service');
      }
      
      this.dataSubject.next({
        ...this.dataSubject.value,
        aiSuggestions: aiResponse,
        loading: false,
        error: null
      });
      
    } catch (error) {
      console.error('Error generating AI suggestions:', error);
      this.dataSubject.next({
        ...this.dataSubject.value,
        loading: false,
        error: 'Failed to generate AI suggestions. Please try again.'
      });
    }
  }

  prepareFinancialData(transactions: Transaction[], stats: Stats): any {
    const categoryBreakdown = this.calculateCategoryBreakdown(transactions, stats);
    const patterns = this.calculateTransactionPatterns(transactions);
    const healthScore = this.calculateHealthScore(transactions, stats);
    const topIncome = this.getTopTransactions(transactions, 'credit', 5);
    const topExpenses = this.getTopTransactions(transactions, 'debit', 5);
    
    return {
      stats: {
        netBalance: stats.total,
        totalIncome: stats.deposit,
        totalExpenses: stats.expense,
        savingsRate: this.getSavingsRateNumber(stats)
      },
      categoryBreakdown: categoryBreakdown,
      patterns: {
        averageTransaction: patterns.averageTransaction,
        largestExpense: patterns.largestExpense,
        largestIncome: patterns.largestIncome,
        totalTransactions: transactions.length,
        creditCount: transactions.filter(t => t.credit_amt > 0).length,
        debitCount: transactions.filter(t => t.debit_amt > 0).length
      },
      topTransactions: {
        income: topIncome,
        expenses: topExpenses
      },
      healthScore: healthScore
    };
  }

  calculateStats(transactions: Transaction[]): Stats {
    const stats = {
      deposit: 0,
      expense: 0,
      total: 0
    };

    transactions.forEach(txn => {
      stats.deposit += parseFloat(String(txn.credit_amt)) || 0;
      stats.expense += parseFloat(String(txn.debit_amt)) || 0;
    });

    stats.total = stats.deposit - stats.expense;
    return stats;
  }

  calculateCategoryBreakdown(transactions: Transaction[], stats: Stats): CategoryBreakdown[] {
    const breakdown: { [key: string]: { amount: number; count: number } } = {};

    transactions.forEach(txn => {
      if (txn.debit_amt > 0) {
        const cat = txn.expense_type || 'other';
        if (!breakdown[cat]) {
          breakdown[cat] = { amount: 0, count: 0 };
        }
        breakdown[cat].amount += parseFloat(String(txn.debit_amt));
        breakdown[cat].count += 1;
      }
    });

    return Object.keys(breakdown).map(cat => ({
      name: cat.charAt(0).toUpperCase() + cat.slice(1),
      amount: breakdown[cat].amount,
      count: breakdown[cat].count,
      percentage: stats.expense > 0 ? (breakdown[cat].amount / stats.expense) * 100 : 0
    })).sort((a, b) => b.amount - a.amount);
  }

  calculateTransactionPatterns(transactions: Transaction[]): any {
    if (transactions.length === 0) {
      return {
        averageTransaction: 0,
        largestExpense: 0,
        largestIncome: 0
      };
    }

    const total = transactions.reduce((sum, txn) =>
      sum + (parseFloat(String(txn.credit_amt)) || 0) + (parseFloat(String(txn.debit_amt)) || 0), 0
    );

    return {
      averageTransaction: total / transactions.length,
      largestExpense: Math.max(...transactions.map(t => parseFloat(String(t.debit_amt)) || 0)),
      largestIncome: Math.max(...transactions.map(t => parseFloat(String(t.credit_amt)) || 0))
    };
  }

  calculateHealthScore(transactions: Transaction[], stats: Stats): number {
    let score = 0;
    const savingsRate = this.getSavingsRateNumber(stats);

    if (savingsRate >= 20) score += 40;
    else score += (savingsRate / 20) * 40;

    if (stats.total >= 0) score += 30;

    if (transactions.length >= 10) score += 15;
    else score += (transactions.length / 10) * 15;

    const expenseRatio = stats.deposit > 0 ? (stats.expense / stats.deposit) : 1;
    if (expenseRatio <= 0.8) score += 15;
    else score += Math.max(0, (1 - expenseRatio) * 15);

    return Math.round(score);
  }

  getTopTransactions(transactions: Transaction[], type: 'credit' | 'debit', limit: number): any[] {
    const filtered = transactions.filter(t => 
      type === 'credit' ? t.credit_amt > 0 : t.debit_amt > 0
    );

    return filtered
      .sort((a, b) => {
        const amountA = type === 'credit' ? a.credit_amt : a.debit_amt;
        const amountB = type === 'credit' ? b.credit_amt : b.debit_amt;
        return amountB - amountA;
      })
      .slice(0, limit)
      .map(t => ({
        description: t.description || 'Transaction',
        amount: type === 'credit' ? t.credit_amt : t.debit_amt,
        date: t.date || t.created_at
      }));
  }

  getSavingsRate(stats: Stats): string {
    if (stats.deposit === 0) return '0';
    return ((stats.deposit - stats.expense) / stats.deposit * 100).toFixed(1);
  }

  getSavingsRateNumber(stats: Stats): number {
    if (stats.deposit === 0) return 0;
    return parseFloat((((stats.deposit - stats.expense) / stats.deposit) * 100).toFixed(1));
  }

  getTopExpenseCategory(transactions: Transaction[]): string {
    const breakdown: { [key: string]: number } = {};
    
    transactions.forEach(txn => {
      if (txn.debit_amt > 0) {
        const cat = txn.expense_type || 'other';
        breakdown[cat] = (breakdown[cat] || 0) + parseFloat(String(txn.debit_amt));
      }
    });

    let topCategory = 'None';
    let maxAmount = 0;

    Object.keys(breakdown).forEach(cat => {
      if (breakdown[cat] > maxAmount) {
        maxAmount = breakdown[cat];
        topCategory = cat.charAt(0).toUpperCase() + cat.slice(1);
      }
    });

    return topCategory;
  }

  getRecommendedSavings(stats: Stats): number {
    return stats.deposit * 0.2;
  }

  getGoalProgress(stats: Stats): string {
    const recommended = this.getRecommendedSavings(stats);
    if (recommended === 0) return '0';
    return Math.min(100, (stats.total / recommended) * 100).toFixed(1);
  }

  getCreditCount(transactions: Transaction[]): number {
    return transactions.filter(t => t.credit_amt > 0).length;
  }

  getDebitCount(transactions: Transaction[]): number {
    return transactions.filter(t => t.debit_amt > 0).length;
  }

  getIconForSuggestion(category: string): string {
    const icons: { [key: string]: string } = {
      'savings': 'fa-piggy-bank',
      'spending': 'fa-shopping-cart',
      'budgeting': 'fa-clipboard-list',
      'investment': 'fa-chart-line',
      'debt': 'fa-credit-card'
    };
    return icons[category] || 'fa-lightbulb';
  }

  getGoalIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'emergency': 'fa-shield-alt',
      'savings': 'fa-piggy-bank',
      'investment': 'fa-chart-line',
      'debt': 'fa-credit-card'
    };
    return icons[type] || 'fa-bullseye';
  }

  retryLoadSuggestions(): void {
    const currentData = this.dataSubject.value;
    this.dataSubject.next({
      ...currentData,
      loading: true,
      error: null
    });
    this.generateAISuggestions(currentData.transactions, currentData.stats);
  }

  navigateToUpgrade(): void {
    this.router.navigate(['/auth']);
  }

  customerLogout(): void {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    localStorage.removeItem('customer');
    localStorage.clear();
    this.router.navigate(['/']);
  }
}