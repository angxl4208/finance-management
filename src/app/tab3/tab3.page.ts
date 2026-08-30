import { Component, OnInit } from '@angular/core';
import { DataService, Expense } from '../services/data.service';
import { ToastController, AlertController } from '@ionic/angular';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: false,
})
export class Tab3Page implements OnInit {
  expenses: Expense[] = [];
  currentMonth: string = '';
  monthsList: string[] = [];

  // Filtered expense lists
  fixedExpenses: Expense[] = [];
  ebExpenses: Expense[] = [];
  liftExpenses: Expense[] = [];
  variableExpenses: Expense[] = [];

  // EB status and tracker info
  // EB status and tracker info (Initial defaults, will be updated by history)
  nextEBDueDate: string = '10 Jul 2026';
  nextEBAmount: number = 30000;
  ebPeriodCovered: string = 'May-June 2026';
  
  // Lift status and tracker info
  nextLiftDueDate: string = '15 Aug 2026';
  liftPeriodCovered: string = 'Year 2026-27';
  liftAMCDescription: string = 'Annual maintenance service contract for 2 passenger lifts.';

  // Variable Expense Form
  newCategory: string = '';
  newAmount: number | null = null;
  newDescription: string = '';
  newDate: string = new Date().toISOString().split('T')[0];

  // Edit Expense Form
  showEditExpenseModal: boolean = false;
  editingExpenseId: string | null = null;
  editCategory: string = '';
  editAmount: number | null = null;
  editDescription: string = '';
  editDate: string = '';
  editType: Expense['type'] = 'Variable';

  // Manual Lift Log Form
  showAddLiftLogModal: boolean = false;
  addLiftCategory: string = 'Lift Repair';
  addLiftAmount: number | null = null;
  addLiftDate: string = new Date().toISOString().split('T')[0];
  addLiftDescription: string = '';

  constructor(
    private dataService: DataService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.monthsList = this.dataService.getMonthsList();
    this.dataService.getCurrentMonth().subscribe(m => {
      this.currentMonth = m;
    });

    this.dataService.getExpenses().subscribe(list => {
      this.expenses = list;
      this.categorizeExpenses();
    });
  }

  onMonthChange() {
    this.dataService.setCurrentMonth(this.currentMonth);
  }

  categorizeExpenses() {
    this.fixedExpenses = this.expenses.filter(e => e.type === 'Fixed');
    this.ebExpenses = this.expenses.filter(e => e.type === 'EB');
    this.liftExpenses = this.expenses.filter(e => e.type === 'Lift');
    this.variableExpenses = this.expenses.filter(e => e.type === 'Variable');
    this.updateTrackerStates();
  }

  updateTrackerStates() {
    // EB Tracker Calculation (Every 2 months)
    if (this.ebExpenses.length > 0) {
      const latestEB = this.ebExpenses[0]; // Assuming sorted by date descending from service
      const latestDate = new Date(latestEB.date);
      
      // Calculate next due (2 months later)
      const nextDate = new Date(latestDate);
      nextDate.setMonth(nextDate.getMonth() + 2);
      this.nextEBDueDate = nextDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      
      // Determine next period label
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const m1 = months[nextDate.getMonth()];
      nextDate.setMonth(nextDate.getMonth() + 1);
      const m2 = months[nextDate.getMonth()];
      this.ebPeriodCovered = `${m1}-${m2} ${nextDate.getFullYear()}`;
    }

    // Lift Tracker Calculation (Every 1 year)
    const liftAMCs = this.liftExpenses.filter(e => e.category.includes('AMC'));
    if (liftAMCs.length > 0) {
      const latestAMC = liftAMCs[0];
      const latestDate = new Date(latestAMC.date);
      
      const nextDate = new Date(latestDate);
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      this.nextLiftDueDate = nextDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
      
      const yearStart = nextDate.getFullYear();
      this.liftPeriodCovered = `Year ${yearStart}-${(yearStart + 1).toString().slice(-2)}`;
    }
  }

  getTotalFixedCosts(): number {
    return this.fixedExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  }

  async recordEBPayment() {
    const alert = await this.alertCtrl.create({
      header: 'Confirm EB Payment',
      message: `Are you sure you want to record the Electricity Bill payment of Rs. 30,000 for period ${this.ebPeriodCovered}?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Confirm',
          handler: async () => {
            // Log EB payment in database
            await this.dataService.addExpense(
              `Electricity Bill (${this.ebPeriodCovered})`,
              30000,
              'EB',
              `Common area electricity charges for ${this.ebPeriodCovered} billing period.`,
              new Date().toISOString().split('T')[0]
            );

            const toast = await this.toastCtrl.create({
              message: 'Electricity Bill payment of Rs. 30,000 recorded successfully!',
              duration: 3000,
              color: 'success'
            });
            await toast.present();
          }
        }
      ]
    });

    await alert.present();
  }

  async recordLiftPayment() {
    const alert = await this.alertCtrl.create({
      header: 'Confirm Lift AMC Payment',
      message: `Are you sure you want to record the Annual Maintenance Contract (AMC) payment of Rs. 90,000 for ${this.liftPeriodCovered}?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Confirm',
          handler: async () => {
            // Log Lift AMC payment in database
            await this.dataService.addExpense(
              `Lift AMC (${this.liftPeriodCovered})`,
              90000,
              'Lift',
              this.liftAMCDescription,
              new Date().toISOString().split('T')[0]
            );

            const toast = await this.toastCtrl.create({
              message: 'Lift AMC payment of Rs. 90,000 recorded successfully!',
              duration: 3000,
              color: 'success'
            });
            await toast.present();
          }
        }
      ]
    });

    await alert.present();
  }

  async addVariableExpense() {
    if (!this.newCategory.trim() || !this.newAmount || this.newAmount <= 0) {
      const alert = await this.alertCtrl.create({
        header: 'Invalid Input',
        message: 'Please provide a valid category and amount greater than 0.',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    await this.dataService.addExpense(
      this.newCategory,
      this.newAmount,
      'Variable',
      this.newDescription,
      this.newDate
    );

    // Reset Form
    this.newCategory = '';
    this.newAmount = null;
    this.newDescription = '';
    this.newDate = new Date().toISOString().split('T')[0];

    const toast = await this.toastCtrl.create({
      message: 'New expense logged successfully!',
      duration: 2500,
      color: 'primary'
    });
    await toast.present();
  }

  async deleteExpense(id: string, category: string) {
    const alert = await this.alertCtrl.create({
      header: 'Delete Expense',
      message: `Are you sure you want to delete the expense entry: "${category}"?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          cssClass: 'danger-button',
          handler: async () => {
            await this.dataService.deleteExpense(id);
            const toast = await this.toastCtrl.create({
              message: 'Expense entry deleted.',
              duration: 2000,
              color: 'danger'
            });
            await toast.present();
          }
        }
      ]
    });

    await alert.present();
  }

  async editExpense(expense: Expense) {
    this.editingExpenseId = expense.id;
    this.editCategory = expense.category;
    this.editAmount = expense.amount;
    this.editDescription = expense.description;
    this.editDate = expense.date;
    this.editType = expense.type;
    this.showEditExpenseModal = true;
  }

  async closeEditExpense() {
    this.showEditExpenseModal = false;
    this.editingExpenseId = null;
  }

  async saveExpenseEdit() {
    if (!this.editCategory.trim() || !this.editAmount || this.editAmount <= 0) {
      const alert = await this.alertCtrl.create({
        header: 'Invalid Input',
        message: 'Please provide a valid category and amount.',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    if (this.editingExpenseId) {
      await this.dataService.updateExpense({
        id: this.editingExpenseId,
        category: this.editCategory,
        amount: this.editAmount,
        description: this.editDescription,
        date: this.editDate,
        type: this.editType
      });

      this.closeEditExpense();

      const toast = await this.toastCtrl.create({
        message: 'Expense updated successfully!',
        duration: 2000,
        color: 'primary'
      });
      await toast.present();
    }
  }

  // --- Manual Lift Log Methods ---
  openAddLiftLog() {
    this.showAddLiftLogModal = true;
    this.addLiftCategory = 'Lift Maintenance';
    this.addLiftAmount = null;
    this.addLiftDescription = '';
    this.addLiftDate = new Date().toISOString().split('T')[0];
  }

  closeAddLiftLog() {
    this.showAddLiftLogModal = false;
  }

  async saveAddLiftLog() {
    if (!this.addLiftCategory.trim() || !this.addLiftAmount || this.addLiftAmount <= 0) {
      const alert = await this.alertCtrl.create({
        header: 'Invalid Input',
        message: 'Please provide a valid category and amount.',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    await this.dataService.addExpense(
      this.addLiftCategory,
      this.addLiftAmount,
      'Lift',
      this.addLiftDescription,
      this.addLiftDate
    );

    this.closeAddLiftLog();

    const toast = await this.toastCtrl.create({
      message: 'Lift service log added successfully!',
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }
}
