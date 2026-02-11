from django.db import models

# Create your models here.
from django.db import models

from customer.models import Customer


class Plan(models.Model):
    type = models.CharField(max_length = 20)
    duration = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add = True)
    customer_id = models.ForeignKey(
        Customer,
        on_delete=models.CASCADE,
        related_name="plans",
    )

    def __str__(self):
        return self.type