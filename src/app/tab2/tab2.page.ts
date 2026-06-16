import { Component, OnInit } from '@angular/core';
import { DataService, Resident, PaymentRecord } from '../services/data.service';
import { ToastController, AlertController, ModalController } from '@ionic/angular';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: false,
})
export class Tab2Page implements OnInit {
  residents: Resident[] = [];
  filteredResidents: Resident[] = [];

  // Filter criteria
  searchTerm: string = '';
  statusFilter: 'All' | 'Paid' | 'Pending' | 'Overdue' = 'All';
  methodFilter: 'All' | 'Bank Transfer' | 'Cash' = 'All';

  // State management
  expandedResId: string | null = null;
  activeReceipt: PaymentRecord | null = null;
  showReceiptModal: boolean = false;

  // Recording Payment Forms
  payAmount: number = 3000;
  payMethod: 'Bank Transfer' | 'Cash' = 'Bank Transfer';

  // Editing Forms
  editingResId: string | null = null;
  editFlatNumber: string = '';
  editName: string = '';
  editMobile: string = '';
  editMethod: 'Bank Transfer' | 'Cash' = 'Bank Transfer';

  // Manual SMS Form
  smsMessage: string = '';

  // Add Resident Form
  showAddResidentModal: boolean = false;
  newFlatNumber: string = '';
  newName: string = '';
  newMobile: string = '';
  newPaymentMethod: 'Bank Transfer' | 'Cash' = 'Bank Transfer';
  newPaymentStatus: 'Paid' | 'Pending' | 'Overdue' = 'Pending';
  newDueAmount: number = 3000;

  constructor(
    private dataService: DataService,
    private toastCtrl: ToastController,
    private alertCtrl: AlertController
  ) {}

  ngOnInit() {
    this.dataService.getResidents().subscribe(list => {
      this.residents = list;
      this.applyFilters();
    });
  }

  applyFilters() {
    this.filteredResidents = this.residents.filter(r => {
      const matchSearch = r.ownerName.toLowerCase().includes(this.searchTerm.toLowerCase()) || 
                          r.flatNumber.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
                          r.mobileNumber.includes(this.searchTerm);
      
      const matchStatus = this.statusFilter === 'All' || r.paymentStatus === this.statusFilter;
      const matchMethod = this.methodFilter === 'All' || r.paymentMethod === this.methodFilter;

      return matchSearch && matchStatus && matchMethod;
    });
  }

  toggleExpandFlat(residentId: string) {
    if (this.expandedResId === residentId) {
      this.expandedResId = null;
      this.editingResId = null;
    } else {
      this.expandedResId = residentId;
      const res = this.residents.find(r => r.id === residentId);
      if (res) {
        this.payAmount = res.dueAmount || 3000;
        this.payMethod = res.paymentMethod;
        this.editingResId = null; // Clear edit mode when switching flats
      }
    }
  }

  // Payment Recording
  async submitPayment(resident: Resident) {
    if (this.payAmount <= 0) {
      const alert = await this.alertCtrl.create({
        header: 'Invalid Amount',
        message: 'Please enter a payment amount greater than 0.',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    await this.dataService.recordPayment(resident.flatNumber, this.payAmount, this.payMethod);
    
    // Auto-view the latest receipt recorded
    const updatedRes = this.dataService.residentsValue.find(r => r.flatNumber === resident.flatNumber);
    if (updatedRes && updatedRes.paymentHistory && updatedRes.paymentHistory.length > 0) {
      this.openReceipt(updatedRes.paymentHistory[0]);
    }

    const toast = await this.toastCtrl.create({
      message: `Payment of Rs. ${this.payAmount} successfully recorded for Flat ${resident.flatNumber}! Confirmation SMS sent.`,
      duration: 3000,
      color: 'success'
    });
    await toast.present();

    // Close expansion or refresh due fields
    this.expandedResId = null;
  }

  // Receipt Visualizer
  openReceipt(record: PaymentRecord) {
    this.activeReceipt = record;
    this.showReceiptModal = true;
  }

  closeReceipt() {
    this.showReceiptModal = false;
    this.activeReceipt = null;
  }

  // Edit resident details
  startEdit(resident: Resident) {
    this.editingResId = resident.id;
    this.editFlatNumber = resident.flatNumber;
    this.editName = resident.ownerName;
    this.editMobile = resident.mobileNumber;
    this.editMethod = resident.paymentMethod;
  }

  cancelEdit() {
    this.editingResId = null;
  }

  async saveResidentEdit(resident: Resident) {
    if (!this.editName.trim() || !this.editMobile.trim()) {
      const alert = await this.alertCtrl.create({
        header: 'Missing Fields',
        message: 'Owner name and mobile number cannot be empty.',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    const updated: Resident = {
      ...resident,
      flatNumber: this.editFlatNumber,
      ownerName: this.editName,
      mobileNumber: this.editMobile,
      paymentMethod: this.editMethod
    };

    await this.dataService.updateResident(updated);
    this.editingResId = null;

    const toast = await this.toastCtrl.create({
      message: `Flat ${resident.flatNumber} details successfully updated!`,
      duration: 2000,
      color: 'primary'
    });
    await toast.present();
  }

  // Add Resident Operations
  openAddResident() {
    this.showAddResidentModal = true;
    this.newFlatNumber = '';
    this.newName = '';
    this.newMobile = '';
    this.newPaymentMethod = 'Bank Transfer';
    this.newPaymentStatus = 'Pending';
    this.newDueAmount = 3000;
  }

  closeAddResident() {
    this.showAddResidentModal = false;
  }

  async saveNewResident() {
    if (!this.newFlatNumber.trim() || !this.newName.trim() || !this.newMobile.trim()) {
      const alert = await this.alertCtrl.create({
        header: 'Missing Fields',
        message: 'Flat number, owner name and mobile number are required.',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    try {
      await this.dataService.addResident({
        flatNumber: this.newFlatNumber,
        ownerName: this.newName,
        mobileNumber: this.newMobile,
        paymentMethod: this.newPaymentMethod,
        paymentStatus: this.newPaymentStatus,
        dueAmount: this.newDueAmount
      });

      this.closeAddResident();

      const toast = await this.toastCtrl.create({
        message: `New resident for Flat ${this.newFlatNumber} added successfully!`,
        duration: 2000,
        color: 'success'
      });
      await toast.present();
    } catch (error: any) {
      const alert = await this.alertCtrl.create({
        header: 'Error',
        message: error.message || 'Could not add resident. Ensure flat number is unique.',
        buttons: ['OK']
      });
      await alert.present();
    }
  }

  async deleteResident(resident: Resident) {
    const alert = await this.alertCtrl.create({
      header: 'Delete Resident',
      message: `Are you sure you want to permanently delete Flat ${resident.flatNumber} (${resident.ownerName}) and all their payment history?`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel'
        },
        {
          text: 'Delete',
          cssClass: 'danger-button',
          handler: async () => {
            try {
              await this.dataService.deleteResident(resident.id);
              const toast = await this.toastCtrl.create({
                message: `Resident for Flat ${resident.flatNumber} deleted.`,
                duration: 2000,
                color: 'danger'
              });
              await toast.present();
            } catch (error: any) {
              const errorAlert = await this.alertCtrl.create({
                header: 'Error',
                message: error.message || 'Could not delete resident.',
                buttons: ['OK']
              });
              await errorAlert.present();
            }
          }
        }
      ]
    });

    await alert.present();
  }

  // Send Manual Notification
  async sendManualSMS(resident: Resident) {
    if (!this.smsMessage.trim()) {
      return;
    }

    await this.dataService.addNotification(
      resident.flatNumber,
      resident.ownerName,
      'Announcement',
      this.smsMessage
    );

    const toast = await this.toastCtrl.create({
      message: `Custom SMS notification dispatched to ${resident.ownerName} (${resident.flatNumber})!`,
      duration: 2500,
      color: 'secondary'
    });
    await toast.present();

    this.smsMessage = '';
  }

  // Individual triggers for reminders
  async triggerReminder(resident: Resident, type: 'Due Reminder' | 'Overdue Reminder') {
    await this.dataService.sendReminder(resident.flatNumber, type);
    const toast = await this.toastCtrl.create({
      message: `${type === 'Due Reminder' ? 'Due reminder' : 'Overdue warning'} SMS sent to ${resident.ownerName}!`,
      duration: 2500,
      color: type === 'Due Reminder' ? 'warning' : 'danger'
    });
    await toast.present();
  }

  getStatusBadgeColor(status: Resident['paymentStatus']): string {
    switch(status) {
      case 'Paid': return 'success';
      case 'Pending': return 'warning';
      case 'Overdue': return 'danger';
      default: return 'medium';
    }
  }

  trackByResident(index: number, resident: Resident) {
    return resident.id;
  }

  getFlatOwnerInitials(name: string): string {
    if (!name) return 'FL';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  getOwnerNameByReceipt(receiptNumber: string): string {
    const res = this.residents.find(r => (r.paymentHistory || []).some(h => h.receiptNumber === receiptNumber));
    return res ? res.ownerName : 'Unknown';
  }

  getFlatNumberByReceipt(receiptNumber: string): string {
    const res = this.residents.find(r => (r.paymentHistory || []).some(h => h.receiptNumber === receiptNumber));
    return res ? res.flatNumber : 'N/A';
  }
}
