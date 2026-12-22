'use client';

import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, ChevronRight, RefreshCw, Repeat, Settings, TrendingUp } from 'lucide-react';
import { useApp } from './AppProvider';
import { BaseMark, TokenAvatar } from './ui';
import { ThemeToggle } from './ThemeToggle';
import { api } from '@/lib/http';
import { formatPercent, formatSignedUsd, formatUsd } from '@/lib/format';
import type { MarketToken } from '@/lib/types';
import { PriceChart } from './PriceChart';

export function HomeView() {
  const { portfolio, openSheet, refreshPortfolio, setTab, me, meLoading, accountError, connectAccount } = useApp();
  const [tokens, setTokens] = useState<MarketToken[]>([]);
  const [loading, setLoading] = useState(true);
  const [markets, setMarkets] = useState<any[]>([]);
  const [marketsLoading, setMarketsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api<{ tokens: MarketToken[] }>('/api/trade?view=trending&network=base')
      .then((data) => { if (active) setTokens(data.tokens.slice(0, 6)); })
      .catch(() => { if (active) setTokens([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setMarketsLoading(true);
    fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,coinbase-wrapped-btc,xrp,dogecoin,cardano,avalanche-2&price_change_percentage=1h,24h,7d')
      .then((r) => r.json())
      .then((data) => { if (active) setMarkets(Array.isArray(data) ? data : []); })
      .catch(() => { if (active) setMarkets([]); })
      .finally(() => { if (active) setMarketsLoading(false); });
    return () => { active = false; };
  }, []);

  const holdings = portfolio.chainBalances.filter((asset) => asset.balance > 0);

  return (
    <div className="fade-up">
      <header className="topbar">
        <div className="brand"><BaseMark size={30} /><span>Coinbase</span></div>
        <nav className="nav-links">
          <a href="#" className="nav-link">Wallet</a>
          <a href="#" className="nav-link">Earn</a>
          <a href="#" className="nav-link">Markets</a>
          <a href="#" className="nav-link">Learn</a>
        </nav>
        <div className="row" style={{ gap: 8 }}>
          <ThemeToggle />
          <button type="button" className="icon-btn" aria-label="Wallet and settings" onClick={() => openSheet({ type: 'settings' })}><Settings size={21} /></button>
        </div>
      </header>

      {!me && !meLoading && (
        <div className="banner" role="status">
          <span>{accountError || 'Connect your wallet account to send, swap and receive payments.'}</span>
          <button type="button" className="btn btn-light btn-sm" style={{ marginLeft: 'auto' }} onClick={() => connectAccount().catch(() => {})}>
            <RefreshCw size={13} />Connect
          </button>
        </div>
      )}

      <section className="hero-center">
        <div className="eyebrow">Total balance</div>
        <button type="button" className="balance-xl" onClick={refreshPortfolio} aria-label="Refresh balance">
          {portfolio.loading && portfolio.totalUsd === null ? (
            <span className="skeleton" style={{ display: 'inline-block', width: 208, height: 46, verticalAlign: 'middle' }} />
          ) : portfolio.totalUsd === null ? (
            <span style={{ color: 'var(--muted)', fontSize: 30 }}>$0.00</span>
          ) : (
            formatUsd(portfolio.totalUsd)
          )}
        </button>
        <div className="row" style={{ justifyContent: 'center', gap: 6, marginTop: 6 }}>
          {portfolio.change24hUsd !== null ? (
            <span className={portfolio.change24hUsd >= 0 ? 'gain small' : 'loss small'}>{formatSignedUsd(portfolio.change24hUsd)} today</span>
          ) : (
            <span className="tiny muted">Base · Ethereum · BNB Smart Chain · Solana</span>
          )}
        </div>

        <div className="action-row">
          <button type="button" className="action-btn" onClick={() => openSheet({ type: 'send', chain: 'base', symbol: 'USDC' })}>
            <span className="action-icon"><ArrowUpRight size={20} /></span>Send
          </button>
          <button type="button" className="action-btn" onClick={() => openSheet({ type: 'receive', chain: 'base' })}>
            <span className="action-icon"><ArrowDownToLine size={20} /></span>Receive
          </button>
          <button type="button" className="action-btn" onClick={() => openSheet({ type: 'swap' })}>
            <span className="action-icon"><Repeat size={19} /></span>Swap
          </button>
          <button type="button" className="action-btn" onClick={() => setTab('trade')}>Trade</button>
        </div>
      </section>

      {portfolio.error && (
        <div className="page-pad" style={{ marginTop: 4 }}>
          <div className="card-soft small" style={{ color: 'var(--muted)' }}>
            <strong style={{ color: 'var(--warn)' }}>Some networks could not be read.</strong>
            <div style={{ marginTop: 3 }}>{portfolio.error.split('.')[0]}.</div>
          </div>
        </div>
      )}

      <section className="section">
        <div className="section-head">
          <h2 className="h2">Assets</h2>
          <button type="button" className="text-link row" onClick={() => setTab('wallet')}>Manage <ChevronRight size={14} /></button>
        </div>
        {holdings.length === 0 ? (
          <div className="card-soft empty small">{portfolio.loading ? 'Loading balances…' : 'No assets yet. Send crypto to this wallet to start.'}</div>
        ) : (
          <div className="card list-card">
            {holdings.map((asset) => (
              <button
                type="button"
                key={`${asset.chain}:${asset.symbol}`}
                className="token-row"
                onClick={() => openSheet({ type: 'token', token: { chain: asset.chain, address: asset.address, symbol: asset.symbol, name: asset.name, priceUsd: asset.priceUsd, change24h: asset.change24h, volume24h: null, liquidityUsd: null, marketCap: null, fdv: null, imageUrl: null, pairAddress: null, dex: null, url: null } })}
              >
                <TokenAvatar symbol={asset.symbol} color={asset.color} />
                <span className="grow">
                  <strong style={{ fontSize: 15 }}>{asset.symbol}</strong>
                  <span className="tiny muted truncate" style={{ display: 'block' }}>{asset.name}</span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: 15 }}>{formatUsd(asset.valueUsd)}</strong>
                  <span className="tiny muted" style={{ display: 'block' }}>{asset.balance.toLocaleString('en-US', { maximumFractionDigits: 4 })} {asset.symbol}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="h2">Trending on Base</h2>
          <button type="button" className="text-link row" onClick={() => setTab('trade')}>See all <ChevronRight size={14} /></button>
        </div>
        <div className="card list-card">
          {loading && tokens.length === 0 ? (
            <div className="skeleton" style={{ height: 120, margin: 8 }} />
          ) : tokens.length === 0 ? (
            <div className="empty small">The live market feed is unavailable right now.</div>
          ) : (
            tokens.map((token) => (
              <button type="button" key={`${token.chain}:${token.address}`} className="token-row" onClick={() => openSheet({ type: 'token', token })}}>
                <TokenAvatar symbol={token.symbol} imageUrl={token.imageUrl} />
                <span className="grow">
                  <strong style={{ fontSize: 15 }}>{token.symbol}</strong>
                  <span className="tiny muted truncate" style={{ display: 'block' }}>{token.name}</span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: 15 }}>{formatUsd(token.priceUsd)}</strong>
                  <span className={`tiny ${((token.change24h ?? 0) >= 0 ? 'gain' : 'loss')}`} style={{ display: 'block' }}>{formatPercent(token.change24h)}</span>
                </span>
              </button>
            ))
          )
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="h2">Markets</h2>
          <span className="tiny muted">via CoinGecko</span>
        </div>
        <div className="card list-card">
          {marketsLoading && markets.length === 0 ? (
            <div className="skeleton" style={{ height: 120, margin: 8 }} />
          ) : markets.length === 0 ? (
            <div className="empty small">Market data is unavailable right now.</div>
          ) : (
            markets.map((coin: any) => (
              <div key={coin.id} className="token-row" style={{ cursor: 'default' }}>
                {coin.image ? (
                  <img src={coin.image} alt={coin.symbol} width={34} height={34} style={{ borderRadius: '50%', flexShrink: 0 }} />
                ) : (
                  <TokenAvatar symbol={coin.symbol?.toUpperCase()} />
                )}
                <span className="grow">
                  <strong style={{ fontSize: 15 }}>{coin.symbol?.toUpperCase()}</strong>
                  <span className="tiny muted truncate" style={{ display: 'block' }}>{coin.name}</span>
                </span>
                <span style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: 15 }}>${coin.current_price?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                  <span className={`tiny ${(coin.price_change_percentage_24h ?? 0) >= 0 ? 'gain' : 'loss'}`} style={{ display: 'block' }}>
                    {(coin.price_change_percentage_24h ?? 0) >= 0 ? '+' : ''}{coin.price_change_percentage_24h?.toFixed(2)}%
                  </span>
                </span>
              </div>
            ))
          )
        </div>
      </section>

      <section className="section">
        <PriceChart chain="base" pool="" symbol="ETH" />
      </section>

      <p className="tiny muted page-pad" style={{ marginTop: 16 }}>Coinbase Wallet is self-custody. Your keys stay on this device.</p>
    </div>
  );
}
