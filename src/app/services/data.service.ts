import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface PaymentRecord {
  month: string; // e.g. "June 2026"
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
  paymentHistory: PaymentRecord[];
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
  readonly EXPECTED_MONTHLY_COLLECTION = 84000;

  constructor() {
    this.loadInitialData();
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

  // Load from LocalStorage or initialize default data
  private loadInitialData() {
    const localResidents = localStorage.getItem('sandstone_residents');
    const localExpenses = localStorage.getItem('sandstone_expenses');
    const localNotifications = localStorage.getItem('sandstone_notifications');

    if (localResidents) {
      let data = JSON.parse(localResidents);
      // Ensure all residents have unique IDs (migration for isolation)
      data = data.map((r: any, idx: number) => {
        if (!r.id || r.id === r.flatNumber) {
          r.id = `res-${Date.now()}-${Math.floor(Math.random() * 1000000)}-${idx}`;
        }
        return r;
      });

      // If the data count is wrong (legacy 28 houses), reset to new 16 house default
      if (data.length !== this.TOTAL_HOUSES) {
        const resetData = this.generateDefaultResidents();
        this.saveResidents(resetData);
        return;
      }

      this.residents$.next(data);
    } else {
      const initialResidents = this.generateDefaultResidents();
      this.residents$.next(initialResidents);
      this.saveResidents(initialResidents);
    }

    if (localExpenses) {
      this.expenses$.next(JSON.parse(localExpenses));
    } else {
      const initialExpenses = this.generateDefaultExpenses();
      this.expenses$.next(initialExpenses);
      this.saveExpenses(initialExpenses);
    }

    if (localNotifications) {
      this.notifications$.next(JSON.parse(localNotifications));
    } else {
      const initialNotifications = this.generateDefaultNotifications();
      this.notifications$.next(initialNotifications);
      this.saveNotifications(initialNotifications);
    }
  }

  // Save changes
  private saveResidents(data: Resident[]) {
    localStorage.setItem('sandstone_residents', JSON.stringify(data));
    this.residents$.next(data);
  }

  private saveExpenses(data: Expense[]) {
    localStorage.setItem('sandstone_expenses', JSON.stringify(data));
    this.expenses$.next(data);
  }

  private saveNotifications(data: SMSNotification[]) {
    localStorage.setItem('sandstone_notifications', JSON.stringify(data));
    this.notifications$.next(data);
  }

  // Reset all data
  resetToDefaults() {
    localStorage.removeItem('sandstone_residents');
    localStorage.removeItem('sandstone_expenses');
    localStorage.removeItem('sandstone_notifications');
    this.loadInitialData();
  }

  // Resident Operations
  updateResident(updated: Resident) {
    // Deep copy the updated resident and the list to ensure no shared references
    const newList = this.residentsValue.map(r => {
      if (r.id === updated.id) {
        return JSON.parse(JSON.stringify(updated));
      }
      return r;
    });
    this.saveResidents(newList);
  }

  recordPayment(flatNumber: string, amount: number, paymentMethod: 'Bank Transfer' | 'Cash') {
    const list = this.residentsValue.map(r => {
      if (r.flatNumber === flatNumber) {
        const receiptNo = `REC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        const newRecord: PaymentRecord = {
          month: this.currentMonth$.value,
          amount: amount,
          paidDate: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
          paymentMethod: paymentMethod,
          receiptNumber: receiptNo
        };
        const updatedHistory = [newRecord, ...r.paymentHistory];
        const newDue = Math.max(0, r.dueAmount - amount);
        const newStatus = newDue === 0 ? 'Paid' : 'Pending';

        // Log Notification for Payment Confirmation
        this.addNotification(
          flatNumber,
          r.ownerName,
          'Payment Confirmation',
          `Dear ${r.ownerName}, thank you! Maintenance fee of Rs. ${amount} for Flat ${flatNumber} has been received via ${paymentMethod} on ${newRecord.paidDate}. Receipt No: ${receiptNo}.`
        );

        return {
          ...r,
          paymentStatus: newStatus as 'Paid' | 'Pending',
          dueAmount: newDue,
          paymentHistory: updatedHistory
        };
      }
      return r;
    });
    this.saveResidents(list);
  }

  // Trigger manual reminder
  sendReminder(flatNumber: string, type: 'Due Reminder' | 'Overdue Reminder') {
    const resident = this.residentsValue.find(r => r.flatNumber === flatNumber);
    if (!resident) return;

    let message = '';
    if (type === 'Due Reminder') {
      message = `Dear ${resident.ownerName}, this is a friendly reminder that the monthly maintenance fee of Rs. 3,000 for Flat ${flatNumber} is due by the 10th of this month. Please ignore if already paid.`;
    } else {
      message = `URGENT: Dear ${resident.ownerName}, the maintenance payment of Rs. 3,000 for Flat ${flatNumber} is OVERDUE. Please make payment immediately to avoid services interruption.`;
    }

    this.addNotification(flatNumber, resident.ownerName, type, message);
  }

  // Trigger reminders for all pending/overdue
  sendBulkReminders(type: 'Due Reminder' | 'Overdue Reminder') {
    const targetStatus = type === 'Due Reminder' ? 'Pending' : 'Overdue';
    this.residentsValue.forEach(r => {
      if (r.paymentStatus === targetStatus) {
        this.sendReminder(r.flatNumber, type);
      }
    });
  }

  // Log notifications
  addNotification(
    flatNumber: string,
    ownerName: string,
    type: SMSNotification['type'],
    message: string
  ) {
    const newSMS: SMSNotification = {
      id: `SMS-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      flatNumber,
      ownerName,
      type,
      message,
      timestamp: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
      status: 'Delivered'
    };
    const updated = [newSMS, ...this.notificationsValue];
    this.saveNotifications(updated);
  }

  // Custom Announcements/Emergency Broadcasts
  broadcastNotification(
    type: 'Announcement' | 'Emergency',
    message: string,
    target: 'All' | 'Unpaid'
  ) {
    this.residentsValue.forEach(r => {
      if (target === 'All' || r.paymentStatus !== 'Paid') {
        this.addNotification(r.flatNumber, r.ownerName, type, message);
      }
    });
  }

  // Expense Operations
  addExpense(category: string, amount: number, type: Expense['type'], description: string, date?: string) {
    const newExpense: Expense = {
      id: `EXP-${Date.now()}`,
      category,
      amount,
      type,
      description,
      date: date || new Date().toISOString().split('T')[0]
    };
    const updated = [newExpense, ...this.expensesValue];
    this.saveExpenses(updated);
  }

  deleteExpense(id: string) {
    const updated = this.expensesValue.filter(e => e.id !== id);
    this.saveExpenses(updated);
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
        const record = r.paymentHistory.find(h => h.month === month);
        totalCollected += record ? record.amount : this.MAINTENANCE_FEE;
      } else if (r.paymentStatus === 'Pending') {
        pendingCount++;
        totalPending += r.dueAmount;
      } else if (r.paymentStatus === 'Overdue') {
        overdueCount++;
        totalOverdue += r.dueAmount;
      }
    });

    // Expenses for this specific month (filter by date month/year or category standard)
    // For June 2026, let's filter expenses matching June 2026 date (YYYY-06)
    const monthlyExpensesList = expenses.filter(e => {
      if (e.type === 'Fixed') return true; // Fixed cost happens every month
      // For variable/EB/lift, check date
      const expDate = new Date(e.date);
      return expDate.getMonth() === 5 && expDate.getFullYear() === 2026; // June is month index 5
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

    // Calculate actual collected so far (based on all history across months)
    let totalCollected = 0;
    residents.forEach(r => {
      r.paymentHistory.forEach(h => {
        totalCollected += h.amount;
      });
    });

    // Forecast: 28 houses * 12 months * 3000 = Rs. 1,008,000
    const projectedMaintenanceCollection = this.TOTAL_HOUSES * this.MAINTENANCE_FEE * 12;

    // Expenses
    const fixedExpensesTotal = 34600 * 12; // Rs. 415,200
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

  // Pre-populate data helper generators
  private generateDefaultResidents(): Resident[] {
    const firstNames = ['Rajesh', 'Priya', 'Amit', 'Sunita', 'Vijay', 'Divya', 'Manoj', 'Kavitha', 'Suresh', 'Lakshmi', 'Ramesh', 'Sandhya', 'Vikram', 'Deepa', 'Sanjay', 'Meera', 'Anand', 'Neha', 'Harish', 'Jyothi'];
    const lastNames = ['Sharma', 'Nair', 'Patel', 'Rao', 'Krishnan', 'Reddy', 'Kumar', 'Hegde', 'Babu', 'Narayanan', 'Singh', 'Joshi', 'Dutt', 'Gupta', 'Pillai', 'Swaroop', 'Srinivasan', 'Deshmukh', 'Murthy', 'Verma'];

    const residents: Resident[] = [];
    const blocks = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    let cashCount = 0;
    let globalIndex = 0;

    blocks.forEach(block => {
      for (let unit = 1; unit <= 4; unit++) {
        const flatNumber = `${block}${unit}`;
        const randomName = `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;
        const mobileNumber = `+91 ${Math.floor(6000000000 + Math.random() * 3999999999)}`;
        
        // Exactly two residents as Cash (at global index 3 and 10)
        let paymentMethod: 'Bank Transfer' | 'Cash' = 'Bank Transfer';
        if (cashCount < 2 && (globalIndex === 3 || globalIndex === 10)) {
          paymentMethod = 'Cash';
          cashCount++;
        }

        // Randomly assign Paid or Pending (and a small chance of Overdue)
        const rand = Math.random();
        let paymentStatus: Resident['paymentStatus'] = rand > 0.4 ? 'Paid' : (rand > 0.1 ? 'Pending' : 'Overdue');
        let dueAmount = paymentStatus === 'Paid' ? 0 : 3000;

        const paymentHistory: PaymentRecord[] = [];
        const months = ['May 2026', 'April 2026', 'March 2026', 'February 2026', 'January 2026'];

        months.forEach((month, idx) => {
          const receiptNo = `REC-2026-${1000 + Math.floor(Math.random() * 9000)}`;
          paymentHistory.push({
            month,
            amount: 3000,
            paidDate: `${5 + idx}-${5 - idx >= 10 ? '0' + (5 - idx) : '05'}-2026, 11:30 AM`,
            paymentMethod,
            receiptNumber: receiptNo
          });
        });

        if (paymentStatus === 'Paid') {
          paymentHistory.unshift({
            month: 'June 2026',
            amount: 3000,
            paidDate: `03-06-2026, 10:15 AM`,
            paymentMethod,
            receiptNumber: `REC-2026-${1000 + Math.floor(Math.random() * 9000)}`
          });
        }

        globalIndex++;
        const residentId = `res-${Date.now()}-${Math.floor(Math.random() * 1000000)}-${globalIndex}`;
        residents.push({
          id: residentId,
          flatNumber,
          ownerName: randomName,
          mobileNumber,
          paymentMethod,
          paymentStatus,
          dueAmount,
          paymentHistory
        });
      }
    });

    return residents;
  }

  private generateDefaultExpenses(): Expense[] {
    const expenses: Expense[] = [
      // Monthly Fixed Costs
      {
        id: 'EXP-FIX-1',
        category: 'Security and House Cleaning Salary',
        amount: 30000,
        date: '2026-06-01',
        type: 'Fixed',
        description: 'Monthly salary for security guard and cleaning crew.'
      },
      {
        id: 'EXP-FIX-2',
        category: 'Generator Diesel',
        amount: 2000,
        date: '2026-06-02',
        type: 'Fixed',
        description: 'Diesel for emergency backup generator.'
      },
      {
        id: 'EXP-FIX-3',
        category: 'Phenyl and Floor Cleaners',
        amount: 1500,
        date: '2026-06-02',
        type: 'Fixed',
        description: 'Consumables for house cleaning.'
      },
      {
        id: 'EXP-FIX-4',
        category: 'Water Maintenance and Garbage Collection',
        amount: 1100,
        date: '2026-06-03',
        type: 'Fixed',
        description: 'Garbage disposal and water supply maintenance.'
      },

      // EB (Electricity Bill) Tracker (Every 2 months)
      {
        id: 'EXP-EB-1',
        category: 'Electricity Bill (Jan-Feb)',
        amount: 30000,
        date: '2026-03-12',
        type: 'EB',
        description: 'Common area electricity charges for Jan & Feb 2026.'
      },
      {
        id: 'EXP-EB-2',
        category: 'Electricity Bill (Mar-Apr)',
        amount: 30000,
        date: '2026-05-10',
        type: 'EB',
        description: 'Common area electricity charges for Mar & Apr 2026.'
      },

      // Annual Lift Maintenance Costs
      {
        id: 'EXP-LIFT-1',
        category: 'Lift 1 Annual Maintenance',
        amount: 45000,
        date: '2026-03-28',
        type: 'Lift',
        description: 'Annual service contract (AMC) fee for Passenger Lift 1.'
      },
      {
        id: 'EXP-LIFT-2',
        category: 'Lift 2 Annual Maintenance',
        amount: 45000,
        date: '2026-04-15',
        type: 'Lift',
        description: 'Annual service contract (AMC) fee for Passenger Lift 2.'
      }
    ];

    return expenses;
  }

  private generateDefaultNotifications(): SMSNotification[] {
    return [
      {
        id: 'SMS-1',
        flatNumber: 'A1',
        ownerName: 'Rajesh Sharma',
        type: 'Overdue Reminder',
        message: 'URGENT: Dear Rajesh Sharma, the maintenance payment of Rs. 3,000 for Flat A1 is OVERDUE. Please make payment immediately to avoid services interruption.',
        timestamp: '07 Jun, 09:00 AM',
        status: 'Delivered'
      },
      {
        id: 'SMS-2',
        flatNumber: 'B2',
        ownerName: 'Divya Reddy',
        type: 'Overdue Reminder',
        message: 'URGENT: Dear Divya Reddy, the maintenance payment of Rs. 3,000 for Flat B2 is OVERDUE. Please make payment immediately to avoid services interruption.',
        timestamp: '07 Jun, 09:01 AM',
        status: 'Delivered'
      },
      {
        id: 'SMS-3',
        flatNumber: 'C3',
        ownerName: 'Ramesh Kumar',
        type: 'Payment Confirmation',
        message: 'Dear Ramesh Kumar, thank you! Maintenance fee of Rs. 3,000 for Flat C3 has been received via Bank Transfer on 03-06-2026. Receipt No: REC-2026-8874.',
        timestamp: '03 Jun, 10:16 AM',
        status: 'Delivered'
      },
      {
        id: 'SMS-4',
        flatNumber: 'All',
        ownerName: 'Apartment Broadcast',
        type: 'Announcement',
        message: 'Dear Residents, lift maintenance is scheduled for Tuesday, 9th June between 10:00 AM and 02:00 PM. Please plan accordingly.',
        timestamp: '05 Jun, 04:00 PM',
        status: 'Delivered'
      }
    ];
  }
}
