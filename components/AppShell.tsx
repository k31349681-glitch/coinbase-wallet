'use client';

import { useEffect, useState } from 'react';
import { House, TrendingUp, Wallet } from 'lucide-react';
import type { AppTab } from '@/lib/types';
import { AppProviders } from './Providers';
import { useApp } from './AppProvider';
import { Onboarding } from './Onboarding';
import { HomeView } from './HomeView';
import { TradeView } from './TradeView';
import { WalletView } from './WalletView';
import { TokenSheet, SwapSheet } from './TradeSheets';
import { PaymentsSheet, PermissionsSheet, ReceiveSheet, RewardsSheet, ScanSheet, SendSheet } from './WalletPanels';
import { SettingsSheet } from './WalletSettings';
import { BaseMark } from './ui';

const NAV: { id: AppTab; label: string; icon: typeof House }[] = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'trade', label: 'Trade', icon: TrendingUp },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
];

function SheetRouter() {
  const { sheet, openSheet } = useApp();
  if (!sheet) return null;
  const close = () => openSheet(null);
  switch (sheet.type) {
    case 'send': return <SendSheet key={`send-${sheet.chain}-${sheet.symbol}-${sheet.paymentSlug}-${sheet.to}`} initialChain={sheet.chain} initialSymbol={sheet.symbol} paymentSlug={sheet.paymentSlug} initialTo={sheet.to} initialMemo={sheet.memo} onClose={close} />;
    case 'receive': return <ReceiveSheet key={`receive-${sheet.chain}`} initialChain={sheet.chain} onClose={close} />;
    case 'scan': return <ScanSheet purpose={sheet.purpose} onClose={close} />;
    case 'swap': return <SwapSheet key={`swap-${sheet.token?.chain}-${sheet.token?.address}`} token={sheet.token} side={sheet.side} onClose={close} />;
    case 'token': return <TokenSheet key={`token-${sheet.token.chain}-${sheet.token.address}`} token={sheet.token} onClose={close} />;
    case 'settings': return <SettingsSheet onClose={close} />;
    case 'payments': return <PaymentsSheet onClose={close} />;
    case 'rewards': return <RewardsSheet onClose={close} />;
    case 'permissions': return <PermissionsSheet onClose={close} />;
    default: return null;
  }
}

function ShellInner() {
  const { status, tab, setTab, toast, me, meLoading, connectAccount } = useApp();
  const [bootError, setBootError] = useState('');

  // Tab navigation events from nested views.
  useEffect(() => {
    const onTab = (event: Event) => {
      const next = (event as CustomEvent<string>).detail as AppTab;
      if (NAV.some((item) => item.id === next)) setTab(next);
    };
    window.addEventListener('baseapp:tab', onTab);
    return () => window.removeEventListener('baseapp:tab', onTab);
  }, [setTab]);

  if (status === 'loading') {
    return (
      <div className="app-bg"><div className="shell center-shell" style={{ alignItems: 'center', justifyContent: 'center', paddingBottom: 0 }}>
        <BaseMark size={64} /><div className="h2" style={{ marginTop: 16 }}>Wallet</div>
        <div className="small muted" style={{ marginTop: 6 }}>Opening your wallet…</div>
      </div></div>
    );
  }

  if (status !== 'unlocked') {
    return <Onboarding />;
  }

  return (
    <div className="app-bg">
      <div className="shell">
        {!me && !meLoading && (
          <div className="banner" style={{ marginTop: 10 }}>
            <span>Wallet account not connected. Payments and rewards need a session.</span>
            <button type="button" className="btn btn-light btn-sm" style={{ marginLeft: 'auto' }} onClick={() => { setBootError(''); connectAccount().catch((error) => setBootError(error instanceof Error ? error.message : 'Connection failed.')); }}>Reconnect</button>
          </div>
        )}
        {bootError && <div className="banner">{bootError}</div>}
        {tab === 'home' && <HomeView />}
        {tab === 'trade' && <TradeView />}
        {tab === 'wallet' && <WalletView />}

        <nav className="bottom-nav" aria-label="Main navigation">
          <div className="nav-inner">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <button type="button" key={item.id} className={`nav-btn ${tab === item.id ? 'active' : ''}`} onClick={() => { setTab(item.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} aria-current={tab === item.id ? 'page' : undefined}>
                  <span className="nav-icon"><Icon size={19} strokeWidth={tab === item.id ? 2.4 : 2} /></span>
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
        <SheetRouter />
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </div>
  );
}

export function AppShell() {
  return <AppProviders><ShellInner /></AppProviders>;
}
