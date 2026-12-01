import React, { useState, useEffect, useRef } from 'react';
import { useDialogFocus } from '../utils/useDialogFocus';
import { X } from 'lucide-react';

const ReturnPolicyModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef(null);
  useDialogFocus(isOpen, () => setIsOpen(false), dialogRef);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-return-policy-modal', handleOpen);
    return () => window.removeEventListener('open-return-policy-modal', handleOpen);
  }, []);

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.4)',
      backdropFilter: 'blur(3px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 11000,
      padding: '1.5rem'
    }} onClick={() => setIsOpen(false)}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '12px',
        width: '100%',
        maxWidth: '560px',
        maxHeight: '85vh',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        animation: 'modalSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)'
      }} ref={dialogRef} role="dialog" aria-modal="true" className="client-service-dialog" onClick={(e) => e.stopPropagation()}>
        
        {/* Close Button */}
        <button
          aria-label="Close"
          onClick={() => setIsOpen(false)}
          style={{
            position: 'absolute',
            top: '1.25rem',
            right: '1.25rem',
            background: 'none',
            border: 'none',
            color: '#6b7280',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'color 0.2s',
            zIndex: 10
          }}
          onMouseOver={(e) => e.currentTarget.style.color = '#111'}
          onMouseOut={(e) => e.currentTarget.style.color = '#6b7280'}
        >
          <X size={20} strokeWidth={1.75} />
        </button>

        {/* Modal Header */}
        <div style={{
          padding: '1.75rem 2rem 1.25rem 2rem',
          borderBottom: '1px solid #f3f4f6'
        }}>
          <h2 style={{
            fontSize: '1.35rem',
            fontWeight: 600,
            color: '#111',
            margin: 0,
            fontFamily: 'var(--font-sans)'
          }}>Exchange & Return Policy</h2>
        </div>

        {/* Modal Content */}
        <div style={{
          padding: '1.5rem 2rem 2rem 2rem',
          overflowY: 'auto',
          textAlign: 'left',
          fontSize: '0.85rem',
          lineHeight: 1.6,
          color: '#374151',
          fontFamily: 'var(--font-sans)',
          scrollbarWidth: 'thin'
        }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div>
              <h3 style={{ fontSize: '0.8rem', fontWeight: 700, color: '#111', textTransform: 'uppercase', margin: '0 0 0.5rem 0', letterSpacing: '0.02em' }}>
                HOW DO I RETURN OR EXCHANGE AN ITEM?
              </h3>
              <p style={{ margin: 0 }}>
                For online purchases, you can exchange your items within <strong>14 days</strong> of receiving your order. Since we do not operate physical retail branches at this time, all exchanges must be processed through our online warehouse.
                <br /><br />
                <strong>To initiate an exchange:</strong>
                <br />
                1. Contact our Customer Support team via email (<strong>support@wearblackloom.com</strong>) or WhatsApp (<strong>03709539945</strong>) with your Order ID and details of the item you wish to exchange.
                <br />
                2. Once approved, pack the item securely in its original packaging with all tags, labels, and the original invoice intact.
                <br />
                3. Ship the item back to our online warehouse (shipping address will be provided by our support team).
                <br />
                4. Once we receive and inspect the returned item, we will process your exchange and dispatch the new item. A standard shipping fee of 299 PKR will apply for dispatching the exchanged item.
              </p>
            </div>

            <div>
              <h3 style={{ fontSize: '0.8rem', fontWeight: 700, color: '#111', textTransform: 'uppercase', margin: '0 0 0.5rem 0', letterSpacing: '0.02em' }}>
                ARE THERE ANY CHARGES FOR RETURNS?
              </h3>
              <p style={{ margin: 0 }}>
                Customers are responsible for paying the shipping costs for returning their items to our warehouse. We do not refund return shipping costs.
              </p>
            </div>

            <div>
              <h3 style={{ fontSize: '0.8rem', fontWeight: 700, color: '#111', textTransform: 'uppercase', margin: '0 0 0.5rem 0', letterSpacing: '0.02em' }}>
                CAN I CANCEL OR AMEND MY ORDER?
              </h3>
              <p style={{ margin: 0 }}>
                Orders can be cancelled at any time before they are processed. Once processed or shipped, orders cannot be cancelled or amended.
              </p>
            </div>

            <div>
              <h3 style={{ fontSize: '0.8rem', fontWeight: 700, color: '#111', textTransform: 'uppercase', margin: '0 0 0.5rem 0', letterSpacing: '0.02em' }}>
                WHICH ITEMS ARE NON-EXCHANGEABLE?
              </h3>
              <p style={{ margin: 0 }}>
                For hygiene and quality assurance, we do not accept exchanges or returns on the following items unless they are faulty or damaged:
                <br />
                • Fragrances
                <br />
                • Accessories / Jewelry
                <br />
                • Undergarments
                <br />
                • Sale / Clearance items (unless there is a sizing issue, in which case exchange is subject to stock availability).
              </p>
            </div>

            <div>
              <h3 style={{ fontSize: '0.8rem', fontWeight: 700, color: '#111', textTransform: 'uppercase', margin: '0 0 0.5rem 0', letterSpacing: '0.02em' }}>
                REFUND POLICY
              </h3>
              <p style={{ margin: 0 }}>
                We follow a strict <strong>No Refund</strong> policy. All purchases are final and non-refundable. However, in the rare event that an item is out of stock or has a manufacturing defect that cannot be replaced, a refund or store credit will be issued.
              </p>
            </div>
          </div>

        </div>

      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes modalSlideUp {
          from {
            transform: translateY(20px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}} />
    </div>
  );
};

export default ReturnPolicyModal;

