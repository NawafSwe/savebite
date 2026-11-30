import { useEffect, useState } from 'react';
import { useApp, virtualNow } from '../store/store';

/** Virtual "now" (real time + demo clock offset). Re-renders every 15 s and whenever the offset changes. */
export function useNow(): Date {
  const offset = useApp((s) => s.clockOffsetMs);
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((x) => x + 1), 15_000);
    return () => clearInterval(id);
  }, []);
  return virtualNow(offset);
}

export function useMe() {
  const session = useApp((s) => s.session);
  const data = useApp((s) => s.data);
  return {
    session,
    buyer: session.buyerId ? data.buyers.find((b) => b.id === session.buyerId) : undefined,
    merchant: session.merchantId ? data.merchants.find((m) => m.id === session.merchantId) : undefined,
  };
}
