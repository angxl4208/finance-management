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

  // Filtered expense lists
  fixedExpenses: Expense[] = [];
  ebExpenses: Expense[] = [];
  liftExpenses: Expense[] = [];
  variableExpenses: Expense[] = [];

  // EB status and tracker info
  nextEBDueDate: string = '10 Jul 2026';
  nextEBAmount: number = 30000;
  ebPeriodCovered: string = 'May-June 2026';

  // Variable Expense Form
  newCategory: string = '';
  newAmount: number | null = null;
  newDescription: string = '';
  newDate: string = new Date().toISOString().split('T')[0];

  constructor(
    private dataService: DataService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.dataService.getExpenses().subscribe(list => {
      this.expenses = list;
      this.categorizeExpenses();
    });
  }

  categorizeExpenses() {
    this.fixedExpenses = this.expenses.filter(e => e.type === 'Fixed');
    this.ebExpenses = this.expenses.filter(e => e.type === 'EB');
    this.liftExpenses = this.expenses.filter(e => e.type === 'Lift');
    this.variableExpenses = this.expenses.filter(e => e.type === 'Variable');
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
            this.dataService.addExpense(
              `Electricity Bill (${this.ebPeriodCovered})`,
              30000,
              'EB',
              `Common area electricity charges for ${this.ebPeriodCovered} billing period.`,
              new Date().toISOString().split('T')[0]
            );

            // Shift due dates/periods forward by 2 months
            this.ebPeriodCovered = 'July-Aug 2026';
            this.nextEBDueDate = '10 Sep 2026';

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

    this.dataService.addExpense(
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
            this.dataService.deleteExpense(id);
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
}
