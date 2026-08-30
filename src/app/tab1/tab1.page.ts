import { Component, OnInit } from '@angular/core';
import { DataService } from '../services/data.service';
import { ToastController } from '@ionic/angular';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: false,
})
export class Tab1Page implements OnInit {
  currentMonth: string = '';
  summary: any = null;
  paidPercent: number = 0;
  strokeDashArray: string = '0, 100';

  historicalData: any[] = [];
  monthsList: string[] = [];

  constructor(
    private dataService: DataService,
    private toastCtrl: ToastController
  ) {}

  ngOnInit() {
    this.monthsList = this.dataService.getMonthsList();
    this.dataService.getCurrentMonth().subscribe(m => {
      this.currentMonth = m;
      this.updateSummary();
    });
    
    // Refresh calculations when residents or expenses change
    this.dataService.getResidents().subscribe(() => this.updateSummary());
    this.dataService.getExpenses().subscribe(() => this.updateSummary());
  }

  onMonthChange() {
    this.dataService.setCurrentMonth(this.currentMonth);
  }

  updateSummary() {
    this.summary = this.dataService.getMonthlySummary(this.currentMonth);
    if (!this.summary) return;

    // Calculate Percent for Gauge
    const target = 28 * 3000; // 84,000
    this.paidPercent = (this.summary.totalCollected / target) * 100;
    
    // SVG Dash Array Calculation (Circumference is ~100 for 15.9r)
    this.strokeDashArray = `${this.paidPercent}, 100`;

    // Calculate historical inflows and outflows dynamically
    this.historicalData = this.dataService.getHistoricalChartData(this.currentMonth);
  }

  // Chart Helpers
  getMaxValue() {
    const values = this.historicalData.map(d => Math.max(d.inflow, d.outflow));
    return Math.max(...values, 100000); // Scale up to at least 100K
  }

  getBarHeight(value: number, max: number) {
    return (value / max) * 120; // Max height in SVG units
  }

  getBarY(value: number, max: number) {
    return 135 - this.getBarHeight(value, max); // Y starts from bottom (135)
  }

  // Bulk SMS Operations
  async sendBulkDueReminders() {
    if (!this.summary || this.summary.pendingCount === 0) return;
    
    await this.dataService.sendBulkReminders('Due Reminder');
    
    const toast = await this.toastCtrl.create({
      message: `Friendly Due Reminders sent to ${this.summary.pendingCount} residents!`,
      duration: 3000,
      color: 'warning',
      position: 'top'
    });
    await toast.present();
  }

  async sendBulkOverdueReminders() {
    if (!this.summary || this.summary.overdueCount === 0) return;

    await this.dataService.sendBulkReminders('Overdue Reminder');

    const toast = await this.toastCtrl.create({
      message: `Overdue Payment Warnings sent to ${this.summary.overdueCount} residents!`,
      duration: 3000,
      color: 'danger',
      position: 'top'
    });
    await toast.present();
  }
}