import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Search, Package, Calendar, Truck, CheckCircle2, Circle, ArrowLeft } from 'lucide-react';

// H8/C6: tracking is a single-document read, gated by an unguessable
// lookup token (sent in the order email) OR by the order ID + the customer
// email on the order. A bare order ID no longer discloses the full order.
// Note: Firestore rules only allow this read for an admin or a signed-in
// user whose verified email matches the order — guests must sign in with
// the email they ordered with. A public tracking endpoint is a TODO.
const TrackOrder = ({ orders = [] }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const orderIdParam = searchParams.get('id') || '';
  const tokenParam = searchParams.get('token') || '';
  const emailParam = searchParams.get('email') || '';
  const [searchVal, setSearchVal] = useState(orderIdParam);
  const [emailVal, setEmailVal] = useState(emailParam);
  const [matchedOrder, setMatchedOrder] = useState(null);
  const [lookupState, setLookupState] = useState('idle'); // idle | loading | found | not-found | needs-auth

  const queryId = orderIdParam.trim().toUpperCase();
  // Keep the admin/local list as a fallback for orders already in memory.
  const localMatch = orders.find(o =>
    o.id.toUpperCase() === queryId ||
    o.id.replace('VF-', '').toUpperCase() === queryId
  );

  useEffect(() => {
    if (!queryId) { setMatchedOrder(null); setLookupState('idle'); return; }
    if (localMatch) { setMatchedOrder(localMatch); setLookupState('found'); return; }
    let cancelled = false;
    (async () => {
      setLookupState('loading');
      try {
        const snap = await getDoc(doc(db, 'orders', queryId));
        if (cancelled) return;
        if (!snap.exists()) { setMatchedOrder(null); setLookupState('not-found'); return; }
        const order = { id: snap.id, ...snap.data() };
        const signedInEmail = auth.currentUser?.email?.toLowerCase();
        const suppliedEmail = (emailParam || '').trim().toLowerCase();
        const emailMatches = suppliedEmail && order.customer?.email?.toLowerCase() === suppliedEmail;
        const tokenMatches = tokenParam && order.lookupToken && order.lookupToken === tokenParam;
        const signedInMatches = signedInEmail && order.customer?.email?.toLowerCase() === signedInEmail;
        if (tokenMatches || emailMatches || signedInMatches) {
          setMatchedOrder(order); setLookupState('found');
        } else {
          setMatchedOrder(null); setLookupState('needs-auth');
        }
      } catch (err) {
        if (cancelled) return;
        // Permission denied for guests: sign in with the order email.
        setMatchedOrder(null);
        setLookupState(err?.code === 'permission-denied' ? 'needs-auth' : 'not-found');
      }
    })();
    return () => { cancelled = true; };
  }, [queryId, tokenParam, emailParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchVal.trim()) {
      const params = { id: searchVal.trim().toUpperCase() };
      if (emailVal.trim()) params.email = emailVal.trim().toLowerCase();
      setSearchParams(params);
    }
  };

  // Helper to format date
  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Stacking Status Order
  const getStatusStep = (status) => {
    switch (status?.toUpperCase()) {
      case 'PENDING': return 1;
      case 'CONFIRMED': return 2;
      case 'PROCESSING': return 3;
      case 'DISPATCHED': return 4;
      case 'DELIVERED': return 5;
      case 'CANCELLED': return -1;
      default: return 0;
    }
  };

  const getTrackingUrl = (courier, cn) => {
    if (!cn) return null;
    const name = courier?.toLowerCase() || '';
    if (name.includes('trax')) {
      return `https://speedy.trax.pk/tracking?cn=${cn}`;
    }
    if (name.includes('leopard') || name.includes('lcs')) {
      return `https://www.leopardscourier.com/tracking?track_number=${cn}`;
    }
    if (name.includes('call') || name.includes('cc')) {
      return `https://cod.callcourier.com.pk/Tracking/Tracking?TrackingNo=${cn}`;
    }
    if (name.includes('tcs')) {
      return `https://www.tcsexpress.com/tracking?tracking_number=${cn}`;
    }
    return null;
  };

  const currentStep = getStatusStep(matchedOrder?.status);

  const steps = [
    { step: 1, label: 'ORDER PLACED', desc: 'Your order has been received.' },
    { step: 2, label: 'CONFIRMED', desc: 'Your order has been confirmed and is being prepared.' },
    { step: 3, label: 'PROCESSING', desc: 'Your order is being packed and processed.' },
    { step: 4, label: 'DISPATCHED', desc: matchedOrder?.courierName ? `Handed over to ${matchedOrder.courierName} for delivery.` : 'Handed over to courier for delivery.' },
    { step: 5, label: 'DELIVERED', desc: 'Parcel delivered to recipient.' },
  ];

  // Calculate the progress line height percentage
  const progressPercent = currentStep <= 1 ? '0%' : currentStep === 2 ? '25%' : currentStep === 3 ? '50%' : currentStep === 4 ? '75%' : '100%';

  return (
    <div style={{ padding: '4rem 0', minHeight: '75vh' }} className="fade-in support-page">
      <div className="container" style={{ maxWidth: '680px' }}>
        
        {/* Back Link */}
        <Link to="/" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          fontSize: '0.72rem',
          color: 'var(--text-secondary)',
          textDecoration: 'none',
          textTransform: 'uppercase',
          letterSpacing: '0.1em',
          marginBottom: '2rem',
          transition: 'color 0.2s'
        }} className="back-link">
          <ArrowLeft size={14} /> Back to Storefront
        </Link>

        {/* Page Title */}
        <h1 style={{
          fontFamily: '"Didot", "Bodoni MT", "Georgia", serif',
          fontSize: '1.85rem',
          fontWeight: 900,
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          marginBottom: '0.75rem',
          textAlign: 'center'
        }}>
          TRACK YOUR PARCEL
        </h1>
        <p style={{
          fontSize: '0.8rem',
          color: 'var(--text-secondary)',
          textAlign: 'center',
          lineHeight: 1.5,
          marginBottom: '2.5rem'
        }}>
          Enter your Order ID (sent to your confirmation email/SMS) to track your delivery status in real time.
        </p>

        {/* Search Bar */}
        <form onSubmit={handleSearch} style={{
          display: 'flex',
          border: '1px solid var(--text-primary)',
          marginBottom: '3rem',
          background: 'var(--bg-primary)'
        }}>
          <input 
            type="text" 
            placeholder="ENTER ORDER ID (E.G. BL-20261201-123)"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            style={{
              flexGrow: 1,
              border: 'none',
              background: 'none',
              padding: '0.9rem 1.25rem',
              fontSize: '0.8rem',
              fontFamily: 'var(--font-sans)',
              letterSpacing: '0.05em',
              outline: 'none',
              color: 'var(--text-primary)'
            }}
          />
          <input
            type="email"
            placeholder="EMAIL USED FOR THE ORDER"
            value={emailVal}
            onChange={(e) => setEmailVal(e.target.value)}
            aria-label="Email used for the order"
            style={{
              border: 'none', borderLeft: '1px solid var(--border-color)',
              background: 'none', padding: '0.9rem 1.25rem',
              fontSize: '0.8rem', fontFamily: 'var(--font-sans)',
              letterSpacing: '0.05em', outline: 'none',
              color: 'var(--text-primary)', minWidth: '220px',
            }}
          />
          <button
            type="submit"
            style={{
              background: 'var(--text-primary)',
              color: 'var(--bg-primary)',
              border: 'none',
              padding: '0 1.5rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'opacity 0.2s'
            }}
            className="search-btn"
          >
            <Search size={18} strokeWidth={1.5} />
          </button>
        </form>

        {/* Results Container */}
        {orderIdParam && lookupState === 'loading' && (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Looking up your order…</p>
        )}
        {orderIdParam && lookupState !== 'loading' && (
          <div className="fade-in">
            {matchedOrder ? (
              <div style={{
                border: '1px solid var(--border-color)',
                padding: '2rem',
                background: 'var(--bg-secondary)'
              }}>
                
                {/* Order header information */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  borderBottom: '1px solid var(--border-color)',
                  paddingBottom: '1.25rem',
                  marginBottom: '2rem',
                  flexWrap: 'wrap',
                  gap: '1rem'
                }}>
                  <div>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: '0.08rem' }}>ORDER NUMBER</span>
                    <h3 style={{ margin: '2px 0 0 0', fontSize: '1.15rem', fontWeight: 900, letterSpacing: '0.03em' }}>{matchedOrder.id}</h3>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontWeight: 600, letterSpacing: '0.08rem' }}>DATE ORDERED</span>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', fontWeight: 500 }}>{formatDate(matchedOrder.date)}</p>
                  </div>
                </div>

                {/* Tracking Progress Timeline */}
                {currentStep === -1 ? (
                  <div style={{
                    padding: '1.25rem',
                    background: 'rgba(245, 108, 108, 0.08)',
                    border: '1px solid #f56c6c',
                    color: '#f56c6c',
                    fontSize: '0.8rem',
                    textAlign: 'center',
                    marginBottom: '2rem',
                    fontWeight: 500,
                    letterSpacing: '0.05em'
                  }}>
                    THIS ORDER HAS BEEN CANCELLED
                  </div>
                ) : (
                  <div style={{ marginBottom: '2.5rem' }}>
                    <h4 style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '1.5rem' }}>DELIVERY PROGRESS</h4>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'relative', paddingLeft: '2.25rem' }}>
                      
                      {/* Left vertical progress bar line */}
                      <div style={{
                        position: 'absolute',
                        left: '11px',
                        top: '12px',
                        bottom: '12px',
                        width: '2px',
                        backgroundColor: 'var(--border-color)',
                        zIndex: 1
                      }} />
                      
                      {/* Active green vertical line overlay */}
                      <div style={{
                        position: 'absolute',
                        left: '11px',
                        top: '12px',
                        height: progressPercent,
                        width: '2px',
                        backgroundColor: 'var(--accent)',
                        zIndex: 2,
                        transition: 'height 0.8s ease'
                      }} />

                      {steps.map(({ step, label, desc }) => (
                        <div key={step} style={{ display: 'flex', flexDirection: 'column', position: 'relative' }}>
                          <div style={{ position: 'absolute', left: '-2.25rem', top: '1px', zIndex: 10, background: 'var(--bg-secondary)', padding: '2px 0' }}>
                            {currentStep >= step ? (
                              <CheckCircle2 size={20} style={{ color: 'var(--accent)' }} fill="var(--bg-secondary)" />
                            ) : (
                              <Circle size={20} style={{ color: 'var(--border-color)' }} fill="var(--bg-secondary)" />
                            )}
                          </div>
                          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: currentStep >= step ? 'var(--text-primary)' : 'var(--text-muted)' }}>{label}</span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '2px' }}>{desc}</span>
                        </div>
                      ))}

                    </div>
                  </div>
                )}

                {/* Courier / Tracking Number Details */}
                {(matchedOrder.status === 'DISPATCHED' || matchedOrder.status === 'DELIVERED') && (
                  <div style={{
                    padding: '1.25rem',
                    background: 'rgba(26, 140, 71, 0.05)',
                    border: '1px solid var(--accent)',
                    marginBottom: '2rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.4rem'
                  }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--accent)', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>COURIER TRACKING DETAILS</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                      CARRIER: <strong>{matchedOrder.courierName?.toUpperCase() || 'STANDARD COURIER'}</strong>
                    </span>
                    {matchedOrder.trackingNum && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.25rem' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>
                          TRACKING NUMBER: <strong style={{ color: 'var(--accent)' }}>{matchedOrder.trackingNum}</strong>
                        </span>
                        
                        {getTrackingUrl(matchedOrder.courierName, matchedOrder.trackingNum) ? (
                          <a 
                            href={getTrackingUrl(matchedOrder.courierName, matchedOrder.trackingNum)}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              alignSelf: 'flex-start',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                              fontSize: '0.72rem',
                              color: '#fff',
                              background: 'var(--text-primary)',
                              padding: '0.4rem 0.8rem',
                              textDecoration: 'none',
                              fontWeight: 600,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              marginTop: '0.4rem',
                              transition: 'opacity 0.2s'
                            }}
                            className="track-external-btn"
                          >
                            Track via Courier Official Website
                          </a>
                        ) : (
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.4 }}>
                            Please copy the tracking number and visit your courier's official website to track.
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Order Summary details */}
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                  <h4 style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: '1rem' }}>PACKAGE DETAILS</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {matchedOrder.items.map((item, idx) => (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                        <span style={{ color: 'var(--text-primary)' }}>
                          {item.title} <span style={{ color: 'var(--text-secondary)' }}>(Size: {item.selectedSize} × {item.qty})</span>
                          {item.orderType === 'PREORDER' && <small style={{ display: 'block', color: '#9a6700', fontWeight: 800 }}>PRE-ORDER{item.expectedDispatchAt ? ` · expected dispatch ${new Date(item.expectedDispatchAt).toLocaleDateString('en-PK')}` : ''}</small>}
                        </span>
                        <span style={{ fontWeight: 600 }}>Rs. {((item.salePrice || item.price) * item.qty).toLocaleString()}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px dashed var(--border-color)', paddingTop: '0.75rem', marginTop: '0.5rem', fontWeight: 700, fontSize: '0.85rem' }}>
                      <span>TOTAL REVENUE (COD)</span>
                      <span>Rs. {matchedOrder.total.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div style={{
                textAlign: 'center',
                padding: '4rem 1.5rem',
                border: '1px solid #f56c6c',
                background: 'rgba(245, 108, 108, 0.04)',
                color: 'var(--text-primary)'
              }}>
                <Package size={36} style={{ color: '#f56c6c', opacity: 0.8, marginBottom: '1rem' }} />
                <h3 style={{ fontSize: '0.95rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase', color: '#f56c6c' }}>{lookupState === 'needs-auth' ? 'SIGN IN TO TRACK THIS ORDER' : 'ORDER NOT FOUND'}</h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.5rem', lineHeight: 1.5, maxWidth: '400px', margin: '0.5rem auto 0 auto' }}>
                  {lookupState === 'needs-auth'
                    ? <>We found order "<strong>{orderIdParam}</strong>", but tracking needs the order email (enter it above) or the tracking link from your confirmation email. Guests: please sign in with the email you ordered with.</>
                    : <>We couldn't find an order matching "<strong>{orderIdParam}</strong>". Please check for typos and try again, or check your confirmation email.</>}
                </p>
              </div>
            )}
          </div>
        )}

      </div>
      <style dangerouslySetInnerHTML={{__html: `
        .back-link:hover {
          color: var(--text-primary) !important;
        }
        .search-btn:hover {
          opacity: 0.85;
        }
      `}} />
    </div>
  );
};

export default TrackOrder;

