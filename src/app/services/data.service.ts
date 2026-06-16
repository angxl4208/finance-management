import { Injectable } from '@angular/core';
import { BehaviorSubject, from } from 'rxjs';
import { SupabaseService } from './supabase.service';

export interface PaymentRecord {
  id?: string;
  month: string;
  amount: number;
  paidDate: string;
  paymentMethod: 'Bank Transfer' | 'Cash';
  receiptNumber: string;
}

export interface Resident {
  id: string;
  flatNumber: string;
  ownerName: string;
  mobileNumber: string;
  paymentMethod: 'Bank Transfer' | 'Cash';
  paymentStatus: 'Paid' | 'Pending' | 'Overdue';
  dueAmount: number;
  paymentHistory?: PaymentRecord[];
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  date: string;
  type: 'Fixed' | 'Variable' | 'EB' | 'Lift';
  description: string;
}

export interface SMSNotification {
  id: string;
  flatNumber: string;
  ownerName: string;
  type: 'Due Reminder' | 'Overdue Reminder' | 'Payment Confirmation' | 'Announcement' | 'Emergency';
  message: string;
  timestamp: string;
  status: 'Sent' | 'Delivered' | 'Failed';
}

@Injectable({
  providedIn: 'root'
})
export class DataService {
  private residents$ = new BehaviorSubject<Resident[]>([]);
  private expenses$ = new BehaviorSubject<Expense[]>([]);
  private notifications$ = new BehaviorSubject<SMSNotification[]>([]);
  private currentMonth$ = new BehaviorSubject<string>('June 2026');

  // Constants
  readonly MAINTENANCE_FEE = 3000;
  readonly TOTAL_HOUSES = 28;

  constructor(private supabase: SupabaseService) {
    this.refreshAllData();
  }

  // Getters for Observables
  getResidents() {
    return this.residents$.asObservable();
  }

  getExpenses() {
    return this.expenses$.asObservable();
  }

  getNotifications() {
    return this.notifications$.asObservable();
  }

  getCurrentMonth() {
    return this.currentMonth$.asObservable();
  }

  // Retrieve current values
  get residentsValue() {
    return this.residents$.value;
  }

  get expensesValue() {
    return this.expenses$.value;
  }

  get notificationsValue() {
    return this.notifications$.value;
  }

  // Data Loading
  async refreshAllData() {
    await Promise.all([
      this.fetchResidents(),
      this.fetchExpenses(),
      this.fetchNotifications()
    ]);
  }

  private async fetchResidents() {
    const { data, error } = await this.supabase.client
      .from('residents')
      .select('*, payment_history(*)');
    
    if (error) {
      console.error('Error fetching residents:', error);
      return;
    }

    const mapped: Resident[] = data.map((r: any) => ({
      id: r.id,
      flatNumber: r.flat_number,
      ownerName: r.owner_name,
      mobileNumber: r.mobile_number,
      paymentMethod: r.payment_method,
      paymentStatus: r.payment_status,
      dueAmount: Number(r.due_amount),
      paymentHistory: r.payment_history.map((h: any) => ({
        id: h.id,
        month: h.month,
        amount: Number(h.amount),
        paidDate: h.paid_date,
        paymentMethod: h.payment_method,
        receiptNumber: h.receipt_number
      }))
    }));

    this.residents$.next(mapped);
  }

  private async fetchExpenses() {
    const { data, error } = await this.supabase.client
      .from('expenses')
      .select('*')
      .order('date', { ascending: false });

    if (error) {
      console.error('Error fetching expenses:', error);
      return;
    }

    this.expenses$.next(data);
  }

  private async fetchNotifications() {
    const { data, error } = await this.supabase.client
      .from('notifications')
      .select('*')
      .order('timestamp', { ascending: false });

    if (error) {
      console.error('Error fetching notifications:', error);
      return;
    }

    const mapped: SMSNotification[] = data.map((n: any) => ({
      id: n.id,
      flatNumber: n.flat_number,
      ownerName: n.owner_name,
      type: n.type,
      message: n.message,
      timestamp: n.timestamp,
      status: n.status
    }));

    this.notifications$.next(mapped);
  }

  // Reset functionality (Clears then re-seeds or just clears if needed)
  async resetToDefaults() {
    // In a real DB, we might want to just clear tables or re-run seed scripts.
    // For now, let's just refresh from the current DB state.
    await this.refreshAllData();
  }

  // Resident Operations
  async updateResident(updated: Resident) {
    const { error } = await this.supabase.client
      .from('residents')
      .update({
        owner_name: updated.ownerName,
        mobile_number: updated.mobileNumber,
        payment_method: updated.paymentMethod,
        payment_status: updated.paymentStatus,
        due_amount: updated.dueAmount
      })
      .eq('id', updated.id);

    if (error) {
      console.error('Error updating resident:', error);
    } else {
      await this.fetchResidents();
    }
  }

  async addResident(newResident: Omit<Resident, 'id' | 'paymentHistory'>) {
    const { error } = await this.supabase.client
      .from('residents')
      .insert({
        flat_number: newResident.flatNumber,
        owner_name: newResident.ownerName,
        mobile_number: newResident.mobileNumber,
        payment_method: newResident.paymentMethod,
        payment_status: newResident.paymentStatus,
        due_amount: newResident.dueAmount
      });

    if (error) {
      console.error('Error adding resident:', error);
      throw error;
    } else {
      await this.fetchResidents();
    }
  }

  async deleteResident(id: string) {
    const { error } = await this.supabase.client
      .from('residents')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting resident:', error);
      throw error;
    } else {
      await this.fetchResidents();
    }
  }

  async recordPayment(flatNumber: string, amount: number, paymentMethod: 'Bank Transfer' | 'Cash') {
    const resident = this.residentsValue.find(r => r.flatNumber === flatNumber);
    if (!resident) return;

    const receiptNo = `REC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newRecord = {
      resident_id: resident.id,
      month: this.currentMonth$.value,
      amount: amount,
      payment_method: paymentMethod,
      receipt_number: receiptNo
      // paid_date is defaulted by DB or we can pass it
    };

    const newDue = Math.max(0, resident.dueAmount - amount);
    const newStatus = newDue === 0 ? 'Paid' : 'Pending';

    const { error: pError } = await this.supabase.client
      .from('payment_history')
      .insert(newRecord);

    if (pError) {
      console.error('Error recording payment:', pError);
      return;
    }

    const { error: rError } = await this.supabase.client
      .from('residents')
      .update({
        payment_status: newStatus,
        due_amount: newDue
      })
      .eq('id', resident.id);

    if (rError) {
      console.error('Error updating resident status:', rError);
    }

    // Log Notification for Payment Confirmation
    await this.addNotification(
      flatNumber,
      resident.ownerName,
      'Payment Confirmation',
      `Dear ${resident.ownerName}, thank you! Maintenance fee of Rs. ${amount} for Flat ${flatNumber} has been received via ${paymentMethod}. Receipt No: ${receiptNo}.`
    );

    await this.fetchResidents();
  }

  // Trigger manual reminder
  async sendReminder(flatNumber: string, type: 'Due Reminder' | 'Overdue Reminder') {
    const resident = this.residentsValue.find(r => r.flatNumber === flatNumber);
    if (!resident) return;

    let message = '';
    if (type === 'Due Reminder') {
      message = `Dear ${resident.ownerName}, this is a friendly reminder that the monthly maintenance fee of Rs. 3,000 for Flat ${flatNumber} is due by the 10th of this month. Please ignore if already paid.`;
    } else {
      message = `URGENT: Dear ${resident.ownerName}, the maintenance payment of Rs. 3,000 for Flat ${flatNumber} is OVERDUE. Please make payment immediately to avoid services interruption.`;
    }

    await this.addNotification(flatNumber, resident.ownerName, type, message);
  }

  // Log notifications
  async addNotification(
    flatNumber: string,
    ownerName: string,
    type: SMSNotification['type'],
    message: string
  ) {
    const { error } = await this.supabase.client
      .from('notifications')
      .insert({
        flat_number: flatNumber,
        owner_name: ownerName,
        type: type,
        message: message,
        status: 'Delivered'
      });

    if (error) {
      console.error('Error adding notification:', error);
    } else {
      await this.fetchNotifications();
    }
  }

  // Custom Announcements/Emergency Broadcasts
  async broadcastNotification(
    type: 'Announcement' | 'Emergency',
    message: string,
    target: 'All' | 'Unpaid'
  ) {
    const promises = this.residentsValue
      .filter(r => target === 'All' || r.paymentStatus !== 'Paid')
      .map(r => this.addNotification(r.flatNumber, r.ownerName, type, message));
    
    await Promise.all(promises);
  }

  // Expense Operations
  async addExpense(category: string, amount: number, type: Expense['type'], description: string, date?: string) {
    const { error } = await this.supabase.client
      .from('expenses')
      .insert({
        category,
        amount,
        type,
        description,
        date: date || new Date().toISOString().split('T')[0]
      });

    if (error) {
      console.error('Error adding expense:', error);
    } else {
      await this.fetchExpenses();
    }
  }

  async updateExpense(updated: Expense) {
    const { error } = await this.supabase.client
      .from('expenses')
      .update({
        category: updated.category,
        amount: updated.amount,
        type: updated.type,
        description: updated.description,
        date: updated.date
      })
      .eq('id', updated.id);

    if (error) {
      console.error('Error updating expense:', error);
      throw error;
    } else {
      await this.fetchExpenses();
    }
  }

  async deleteExpense(id: string) {
    const { error } = await this.supabase.client
      .from('expenses')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting expense:', error);
    } else {
      await this.fetchExpenses();
    }
  }

  // Financial Summary Computations
  getMonthlySummary(month: string = 'June 2026') {
    const residents = this.residentsValue;
    const expenses = this.expensesValue;

    // Collections
    let totalCollected = 0;
    let totalPending = 0;
    let totalOverdue = 0;
    let pendingCount = 0;
    let overdueCount = 0;
    let paidCount = 0;

    residents.forEach(r => {
      if (r.paymentStatus === 'Paid') {
        paidCount++;
        // Find payment record for this month
        const records = r.paymentHistory || [];
        const record = records.find(h => h.month === month);
        totalCollected += record ? record.amount : this.MAINTENANCE_FEE;
      } else if (r.paymentStatus === 'Pending') {
        pendingCount++;
        totalPending += r.dueAmount;
      } else if (r.paymentStatus === 'Overdue') {
        overdueCount++;
        totalOverdue += r.dueAmount;
      }
    });

    // Expenses for this specific month
    const monthlyExpensesList = expenses.filter(e => {
      if (e.type === 'Fixed') return true; 
      const expDate = new Date(e.date);
      return expDate.getMonth() === 5 && expDate.getFullYear() === 2026; // June
    });

    const totalExpenses = monthlyExpensesList.reduce((sum, e) => sum + e.amount, 0);

    return {
      totalCollected,
      totalPending,
      totalOverdue,
      pendingCount,
      overdueCount,
      paidCount,
      totalExpenses,
      netBalance: totalCollected - totalExpenses,
      expensesList: monthlyExpensesList
    };
  }

  getAnnualSummary() {
    const residents = this.residentsValue;
    const expenses = this.expensesValue;

    // Calculate actual collected so far
    let totalCollected = 0;
    residents.forEach(r => {
      (r.paymentHistory || []).forEach(h => {
        totalCollected += h.amount;
      });
    });

    const projectedMaintenanceCollection = this.TOTAL_HOUSES * this.MAINTENANCE_FEE * 12;

    // Expenses
    const fixedExpensesTotal = 34600 * 12; 
    const ebExpensesTotal = expenses.filter(e => e.type === 'EB').reduce((sum, e) => sum + e.amount, 0);
    const liftExpensesTotal = expenses.filter(e => e.type === 'Lift').reduce((sum, e) => sum + e.amount, 0);
    const variableExpensesTotal = expenses.filter(e => e.type === 'Variable').reduce((sum, e) => sum + e.amount, 0);

    const totalExpenses = fixedExpensesTotal + ebExpensesTotal + liftExpensesTotal + variableExpensesTotal;

    return {
      totalCollected,
      projectedCollection: projectedMaintenanceCollection,
      fixedExpensesTotal,
      ebExpensesTotal,
      liftExpensesTotal,
      variableExpensesTotal,
      totalExpenses,
      netBalance: totalCollected - totalExpenses
    };
  }

  // Trigger reminders for all pending/overdue
  async sendBulkReminders(type: 'Due Reminder' | 'Overdue Reminder') {
    const targetStatus = type === 'Due Reminder' ? 'Pending' : 'Overdue';
    const targets = this.residentsValue.filter(r => r.paymentStatus === targetStatus);
    
    for (const r of targets) {
      await this.sendReminder(r.flatNumber, type);
    }
  }
}
