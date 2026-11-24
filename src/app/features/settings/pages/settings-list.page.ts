import { Component, inject, OnInit, ChangeDetectionStrategy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SettingsStore } from '../state/settings.store';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { AdminSessionService } from '../../../core/auth/session.service';

@Component({
  selector: 'admin-settings-list-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    InrCurrencyPipe,
  ],
  templateUrl: './settings-list.page.html',
  styleUrls: ['./settings-list.page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsListPageComponent implements OnInit {
  readonly store = inject(SettingsStore);
  readonly sessionService = inject(AdminSessionService);

  readonly activeTab = signal<string>('GENERAL');

  // Form State
  maintenanceMode = false;
  maintenanceBanner = 'Platform under scheduled maintenance for database index optimization. Storefront orders will resume shortly.';
  inactivityLockMinutes = 15;
  enforceMfa = true;
  passwordMinLength = 10;
  supportHotline = '+91 8000-685523';
  complianceEmail = 'compliance@nukkadnow.in';
  maxCancellationWindowMins = 5;
  autoApproveRefundThresholdRupees = 500;
  dualSignRefundThresholdRupees = 5000;

  // Third-party API keys state (masked)
  razorpayKey = 'rzp_live_982743918234';
  googleMapsKey = 'AIzaSyD-84920193857201948201';
  msg91SenderId = 'NUKKAD';
  fcmProject = 'nukkadnow-prod';

  // Save Confirmation Modal
  showSaveModal = signal<boolean>(false);
  saveAuditReason = 'OPERATIONAL_POLICY_UPDATE';
  saveJustification = '';
  isSavedToast = signal<boolean>(false);

  ngOnInit(): void {
    this.store.loadSettings();
    const current = this.store.settings();
    if (current) {
      this.populateForm(current);
    }
  }

  populateForm(data: any): void {
    if (data.maintenanceMode !== undefined) this.maintenanceMode = data.maintenanceMode;
    if (data.maintenanceBanner) this.maintenanceBanner = data.maintenanceBanner;
    if (data.inactivityLockMinutes) this.inactivityLockMinutes = data.inactivityLockMinutes;
    if (data.enforceMfa !== undefined) this.enforceMfa = data.enforceMfa;
    if (data.passwordMinLength) this.passwordMinLength = data.passwordMinLength;
    if (data.supportHotline) this.supportHotline = data.supportHotline;
    if (data.complianceEmail) this.complianceEmail = data.complianceEmail;
    if (data.maxCancellationWindowMins) this.maxCancellationWindowMins = data.maxCancellationWindowMins;
    if (data.autoApproveRefundThresholdPaise) this.autoApproveRefundThresholdRupees = Math.round(data.autoApproveRefundThresholdPaise / 100);
    if (data.dualSignRefundThresholdPaise) this.dualSignRefundThresholdRupees = Math.round(data.dualSignRefundThresholdPaise / 100);
  }

  setTab(tab: string): void {
    this.activeTab.set(tab);
  }

  refresh(): void {
    this.store.loadSettings();
  }

  openSaveDialog(): void {
    this.saveJustification = '';
    this.showSaveModal.set(true);
  }

  closeSaveDialog(): void {
    this.showSaveModal.set(false);
  }

  confirmSave(): void {
    const payload = {
      maintenanceMode: this.maintenanceMode,
      maintenanceBanner: this.maintenanceBanner,
      inactivityLockMinutes: Number(this.inactivityLockMinutes),
      enforceMfa: this.enforceMfa,
      passwordMinLength: Number(this.passwordMinLength),
      supportHotline: this.supportHotline,
      complianceEmail: this.complianceEmail,
      maxCancellationWindowMins: Number(this.maxCancellationWindowMins),
      autoApproveRefundThresholdPaise: this.autoApproveRefundThresholdRupees * 100,
      dualSignRefundThresholdPaise: this.dualSignRefundThresholdRupees * 100,
    };

    this.store.saveSettings(payload, this.saveAuditReason).subscribe(() => {
      this.closeSaveDialog();
      this.isSavedToast.set(true);
      setTimeout(() => this.isSavedToast.set(false), 3000);
    });
  }
}
