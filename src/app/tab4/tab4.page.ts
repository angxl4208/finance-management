import { Component, OnInit } from '@angular/core';
import { DataService, SMSNotification, Resident } from '../services/data.service';

@Component({
  selector: 'app-tab4',
  templateUrl: 'tab4.page.html',
  styleUrls: ['tab4.page.scss'],
  standalone: false,
})
export class Tab4Page implements OnInit {
  selectedMonth: string = '';
  monthsList: string[] = [];
  
  // Broadcast Form
  broadcastType: 'Announcement' | 'Emergency' = 'Announcement';
  broadcastTarget: 'All' | 'Unpaid' = 'All';
  broadcastMessage: string = '';

  // Report Data
  monthlyReport: any = null;
  annualReport: any = null;

  // Logs
  notifications: SMSNotification[] = [];

  // Template presets
  templates = {
    announcement: 'Dear Residents, lift maintenance is scheduled for Tuesday, 9th June between 10:00 AM and 02:00 PM. Please plan accordingly.',
    emergency: 'EMERGENCY: Common water tank cleaning is scheduled tomorrow from 8:00 AM to 12:00 PM. Water supply will be suspended during this time.',
    due: 'Dear Residents, this is a friendly reminder that the monthly maintenance fee of Rs. 3,000 for your flat is due by the 10th of this month. Please pay if not done already.',
    overdue: 'URGENT: Your monthly maintenance fee of Rs. 3,000 is overdue. Please settle the pending amount immediately to avoid penalty.'
  };

  constructor(private dataService: DataService) {}

  ngOnInit() {
    this.monthsList = this.dataService.getMonthsList();
    this.dataService.getCurrentMonth().subscribe(m => {
      this.selectedMonth = m;
      this.generateReports();
    });

    this.dataService.getNotifications().subscribe(logs => {
      this.notifications = logs;
    });

    this.dataService.getResidents().subscribe(() => {
      this.generateReports();
    });

    this.dataService.getExpenses().subscribe(() => {
      this.generateReports();
    });
  }

  generateReports() {
    this.monthlyReport = this.dataService.getMonthlySummary(this.selectedMonth);
    this.annualReport = this.dataService.getAnnualSummary();
  }

  onMonthChange() {
    this.dataService.setCurrentMonth(this.selectedMonth);
  }

  selectTemplate(type: 'announcement' | 'emergency' | 'due' | 'overdue') {
    this.broadcastMessage = this.templates[type];
    if (type === 'due' || type === 'overdue') {
      this.broadcastTarget = 'Unpaid';
      this.broadcastType = type === 'overdue' ? 'Emergency' : 'Announcement';
    } else {
      this.broadcastTarget = 'All';
      this.broadcastType = type === 'emergency' ? 'Emergency' : 'Announcement';
    }
  }

  async sendBroadcast() {
    if (!this.broadcastMessage.trim()) {
      return;
    }

    // Trigger service broadcast
    await this.dataService.broadcastNotification(
      this.broadcastType,
      this.broadcastMessage,
      this.broadcastTarget
    );

    // Reset input
    this.broadcastMessage = '';
  }

  getNotificationIcon(type: SMSNotification['type']): string {
    switch(type) {
      case 'Due Reminder': return 'alarm-outline';
      case 'Overdue Reminder': return 'warning-outline';
      case 'Payment Confirmation': return 'checkmark-circle-outline';
      case 'Announcement': return 'megaphone-outline';
      case 'Emergency': return 'alert-circle-outline';
      default: return 'mail-outline';
    }
  }

  getNotificationColor(type: SMSNotification['type']): string {
    switch(type) {
      case 'Due Reminder': return 'warning';
      case 'Overdue Reminder': return 'danger';
      case 'Payment Confirmation': return 'success';
      case 'Announcement': return 'primary';
      case 'Emergency': return 'danger';
      default: return 'medium';
    }
  }
}
