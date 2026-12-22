'use client';

import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { cn } from '@/lib/format';

/** Coinbase logo: uses the actual Coinbase logo image from the attached ZIP. */
export function CoinbaseLogo({ size = 32 }: { size?: number }) {
  return (
    <img
      src="/coinbase-logo.png"
      alt="Coinbase"
      width={size}
      height={size}
      style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0, display: 'inline-block' }}
      aria-hidden="true"
    />
  );
}

export { CoinbaseLogo as WalletMark };
export { CoinbaseLogo as BaseMark };
