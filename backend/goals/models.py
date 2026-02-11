# goals/models.py
from django.db import models
from customer.models import Customer
from django.utils import timezone

class Goal(models.Model):
    CATEGORY_CHOICES = [
        ('savings', 'Savings'),
        ('investment', 'Investment'),
        ('purchase', 'Purchase'),
        ('travel', 'Travel'),
        ('education', 'Education'),
        ('health', 'Health'),
        ('other', 'Other'),
    ]
    
    # Goal identification
    goal_id = models.CharField(max_length=100, unique=True)
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, null=True)
    
    # Amounts
    target_amount = models.DecimalField(max_digits=12, decimal_places=2)
    current_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Category and dates
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other')
    target_date = models.DateField(blank=True, null=True)
    
    # Timestamps
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Relationship
    customer = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="goals"
    )
    
    class Meta:
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.name} - {self.customer.name}"
    
    @property
    def progress_percentage(self):
        if self.target_amount == 0:
            return 0
        return min(100, (float(self.current_amount) / float(self.target_amount)) * 100)
    
    @property
    def is_completed(self):
        return self.current_amount >= self.target_amount


class GoalTransaction(models.Model):
    """Link table between Goals and Transactions"""
    goal = models.ForeignKey(
        Goal,
        on_delete=models.CASCADE,
        related_name="goal_transactions"
    )
    transaction = models.ForeignKey(
        'transaction.Transaction',  # Update with your actual app name
        on_delete=models.CASCADE,
        related_name="linked_goals"
    )
    amount_contributed = models.DecimalField(max_digits=12, decimal_places=2)
    created_at = models.DateTimeField(default=timezone.now)
    
    class Meta:
        unique_together = ['goal', 'transaction']
    
    def __str__(self):
        return f"{self.goal.name} - {self.transaction.transaction_id}"