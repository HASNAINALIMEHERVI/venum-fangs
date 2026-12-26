import { useEffect, useRef, useState } from 'react';
import './reviews.css';

async function compress(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10000000)
    throw new Error('Choose a JPG, PNG or WebP up to 10 MB.');
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, 1080 / Math.max(image.width,image.height));
    canvas.width = Math.max(1, Math.round(image.width * ratio));
    canvas.height = Math.max(1, Math.round(image.height * ratio));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    for (const quality of [.85,.7,.5,.35]) {
      const data = canvas.toDataURL('image/jpeg',quality);
      if (data.startsWith('data:image/jpeg;base64,') && data.length < 460000) return data;
    }
  } finally { URL.revokeObjectURL(image.src); }
  throw new Error('Try a smaller photo.');
}

export default function Reviews({product}) {
  const dialog = useRef(null);
  useEffect(() => {
    const panel = dialog.current;
    const viewport = window.visualViewport;
    if (!viewport) return;
    function positionPanel() {
      if (!panel.open) return;
      panel.style.setProperty('--review-x', (viewport.offsetLeft + viewport.width / 2) + 'px');
      panel.style.setProperty('--review-y', (viewport.offsetTop + viewport.height / 2) + 'px');
      panel.style.setProperty('--review-width', viewport.width + 'px');
      panel.style.setProperty('--review-height', viewport.height + 'px');
    }
    const observer = new MutationObserver(positionPanel);
    observer.observe(panel, {attributes: true, attributeFilter: ['open']});
    viewport.addEventListener('resize', positionPanel);
    viewport.addEventListener('scroll', positionPanel);
    return () => {
      observer.disconnect();
      viewport.removeEventListener('resize', positionPanel);
      viewport.removeEventListener('scroll', positionPanel);
    };
  }, []);
  const [rows,setRows] = useState(null);
  const [reload,refresh] = useState(0);
  const [busy,setBusy] = useState(false);
  const [photo,setPhoto] = useState('');
  const [error,setError] = useState('');
  const [sent,setSent] = useState(false);
  useEffect(()=>{
    const controller = new AbortController();
    fetch('/api/reviews?product='+encodeURIComponent(product),{signal:controller.signal})
      .then(r=>r.json()).then(data=>{
        if (!controller.signal.aborted) setRows(Array.isArray(data)?data:false);
      }).catch(()=>{if (!controller.signal.aborted) setRows(false);});
    return ()=>controller.abort();
  },[product,reload]);

  async function choose(e) {
    const input = e.target;
    const file = input.files[0];

    if (!file) return;
    setBusy(true); setError(''); setPhoto('');
    try { setPhoto(await compress(file)); }
    catch (err) { input.value = ''; setError(err.name==='Error'?err.message:'Cannot read this photo. Try another.'); }
    finally { setBusy(false); }
  }

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const suffix = String(data.order).toUpperCase().replace(/[\s\u200B-\u200D\uFEFF]/g,'')
      .replace(/^#/,'').replace(/^BL[-‐‑–—]/,'');
    data.order = 'BL-' + suffix;
    if (![8,32].includes(suffix.length)) {
      setError('You entered ' + suffix.length + ' characters after BL-. Copy all 8 or 32 characters from the receipt, including the last one.');
      return;
    }
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/reviews',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...data,product,rating:Number(data.rating),photo:photo.split(',')[1]})
      });
      const result = await response.json();
      if (!response.ok || !result.ok) return setError(result.error || 'Please try again.');
      form.reset(); setPhoto(''); setSent(true); dialog.current.close();
      refresh(n=>n+1);
    } catch { setError('Could not confirm submission. Check your connection and try again.'); }
    finally { setBusy(false); }
  }

  return <section className="bl-feedback">
    <h2>Customer reviews</h2>
    {rows?.length>0 && <p><strong>★ {(rows.reduce((s,r)=>s+r.rating,0)/rows.length).toFixed(1)} / 5</strong> · {rows.length} {rows.length===1?'review':'reviews'}</p>}
    {rows===null && <p>Loading reviews…</p>}
    {rows===false && <p>Reviews unavailable. <button type="button" onClick={()=>refresh(n=>n+1)}>Retry</button></p>}
    {rows?.length===0 && <p>No reviews yet. How did yours fit?</p>}
    <button type="button" onClick={()=>{setSent(false);dialog.current.showModal();dialog.current.scrollTop=0;dialog.current.querySelector("h2").focus({preventScroll:true});}}>Write a review</button>
    {sent && <p role="status">Thank you. Your review was published.</p>}
    <dialog ref={dialog} aria-labelledby="feedback-title" onCancel={e=>{if(busy)e.preventDefault();}}>
      <form onSubmit={submit}>
        <h2 id="feedback-title" tabIndex={-1}>Write a review</h2>
        <small>Enter the 8 or 32 characters from your receipt, with or without BL-. Reviews open after delivery. Your order and email stay private.</small>
        <label>Order reference<input name="order" placeholder="BL-7K4M9PX2" required maxLength={80}/></label>
        <label>Checkout email<input name="email" type="email" required maxLength={254}/></label>
        <label>Public display name<input name="name" required maxLength={50}/></label>
        <label>Rating<select name="rating" defaultValue="" required>
          <option value="" disabled>Select stars</option>
          {[5,4,3,2,1].map(n=><option key={n} value={n}>{'★'.repeat(n)} · {n}/5</option>)}
        </select></label>
        <label>Your review<textarea name="text" required rows={3} maxLength={1200} placeholder="Tell us about the fit, fabric or finish."/></label>
        <label>Add a public photo (optional) · JPG, PNG or WebP up to 10 MB
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={choose}/>
        </label>
        {photo && <div><img src={photo} alt="Review preview"/> <button type="button" disabled={busy} onClick={()=>{dialog.current.querySelector('input[type=file]').value=''; setPhoto('');}}>Remove photo</button></div>}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} type="submit">{busy?'Working…':'Publish review'}</button>
        <button type="button" disabled={busy} onClick={()=>dialog.current.close()}>Cancel</button>
      </form>
    </dialog>
    {rows && rows.map((r,i)=><article key={i}>
      <strong>{r.name}</strong> {r.verified && <small>✓ Verified purchase</small>}
      <div aria-label={r.rating+' out of 5'}>{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)} {r.date && <small>{new Date(r.date).toLocaleDateString()}</small>}</div>
      <p>{r.text}</p>
      {r.photo && <a href={r.photo} target="_blank" rel="noopener noreferrer"><img loading="lazy" src={r.photo} alt="Customer product photo"/></a>}
    </article>)}
  </section>;
}
