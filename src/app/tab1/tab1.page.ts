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
  currentMonth: string = 'June 2026';
  summary: any = null;

  // Chart properties
  paidPercent: number = 0;
  strokeDashArray: string = '0, 100';

  // Inflow vs Outflow Historical Data (for SVG rendering)
  historicalData = [
    { label: 'Jan', inflow: 84000, outflow: 34600 },
    { label: 'Feb', inflow: 84000, outflow: 34600 },
    { label: 'Mar', inflow: 84000, outflow: 109600 }, // EB + Lift 1 AMC
    { label: 'Apr', inflow: 84000, outflow: 79600 },  // Lift 2 AMC
    { label: 'May', inflow: 84000, outflow: 64600 },  // EB
    { label: 'Jun', inflow: 60000, outflow: 34600 }   // Current June partial
  ];

  constructor(
    private dataService: DataService,
    private toastCtrl: ToastController
  ) {}

  ngOnInit() {
    this.dataService.getCurrentMonth().subscribe(m => {
      this.currentMonth = m;
    });

    this.dataService.getResidents().subscribe(() => {
      this.refreshData();
    });

    this.dataService.getExpenses().subscribe(() => {
      this.refreshData();
    });
  }

  refreshData() {
    this.summary = this.dataService.getMonthlySummary(this.currentMonth);
    
    // Recalculate collection percentage
    if (this.summary) {
      const totalCount = this.summary.paidCount + this.summary.pendingCount + this.summary.overdueCount;
      if (totalCount > 0) {
        this.paidPercent = (this.summary.paidCount / totalCount) * 100;
        
        // Circular progress values
        // Circumference of radius 15.915 is exactly 100
        const strokeLength = this.paidPercent;
        const emptyLength = 100 - strokeLength;
        this.strokeDashArray = `${strokeLength}, ${emptyLength}`;
      }
    }

    // Update June inflow based on actual collections
    if (this.summary) {
      const juneData = this.historicalData.find(d => d.label === 'Jun');
      if (juneData) {
        juneData.inflow = this.summary.totalCollected;
        juneData.outflow = this.summary.totalExpenses;
      }
    }
  }

  async sendBulkDueReminders() {
    await this.dataService.sendBulkReminders('Due Reminder');
    const toast = await this.toastCtrl.create({
      message: `Due reminder SMS notifications sent to ${this.summary.pendingCount} pending residents!`,
      duration: 3000,
      color: 'warning',
      position: 'bottom'
    });
    await toast.present();
    this.refreshData();
  }

  async sendBulkOverdueReminders() {
    await this.dataService.sendBulkReminders('Overdue Reminder');
    const toast = await this.toastCtrl.create({
      message: `Overdue warning SMS notifications sent to ${this.summary.overdueCount} overdue residents!`,
      duration: 3000,
      color: 'danger',
      position: 'bottom'
    });
    await toast.present();
    this.refreshData();
  }

  // Helper methods to calculate SVG chart coordinates
  getMaxValue(): number {
    let maxVal = 0;
    this.historicalData.forEach(d => {
      if (d.inflow > maxVal) maxVal = d.inflow;
      if (d.outflow > maxVal) maxVal = d.outflow;
    });
    return maxVal || 120000;
  }

  getBarHeight(value: number, maxVal: number): number {
    const chartHeight = 120; // Max height in SVG
    return (value / maxVal) * chartHeight;
  }

  getBarY(value: number, maxVal: number): number {
    const chartHeight = 120;
    const padding = 15;
    return padding + (chartHeight - this.getBarHeight(value, maxVal));
  }
}
