import { useEffect, useMemo, useState } from 'react';
const sampleDonations = [
  { _id: 'sample-1', title: 'Fresh vegetable pulao', category: 'Prepared meals', quantity: 34, unit: 'meal boxes', city: 'Thane', area: 'Naupada', pickupWindow: 'Today · 1:30–3:00 pm', donorName: 'Saffron & Soil Kitchen', note: 'Packed fresh today. Please bring reusable crates.', status: 'Posted' },
  { _id: 'sample-2', title: 'Seasonal fruit boxes', category: 'Fresh produce', quantity: 18, unit: 'boxes', city: 'Navi Mumbai', area: 'Vashi', pickupWindow: 'Today · 3:00–5:30 pm', donorName: 'GreenBasket Market', note: 'Bananas, guavas and sweet limes, ready for pickup.', status: 'Posted' },
  { _id: 'sample-3', title: 'Whole wheat pav & rolls', category: 'Bakery', quantity: 42, unit: 'packs', city: 'Mumbai', area: 'Chembur', pickupWindow: 'Today · 5:00–6:30 pm', donorName: 'The Daily Oven', note: 'Baked this morning; best shared by tonight.', status: 'Posted' }
];

function Icon({ name, size = 18 }) {
  const icons = {
    leaf: <><path d="M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-7 8-16Z"/><path d="M4 21c3-5 6-8 12-11"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    box: <><path d="m4 7 8-4 8 4v10l-8 4-8-4V7Z"/><path d="m4 7 8 4 8-4M12 11v10"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    heart: <path d="M20.8 8.6c0 5.3-8.8 11-8.8 11s-8.8-5.7-8.8-11A4.6 4.6 0 0 1 12 6.3a4.6 4.6 0 0 1 8.8 2.3Z"/>,
    user: <><circle cx="12" cy="8" r="3.5"/><path d="M4.5 21c.5-4.2 3.2-6.5 7.5-6.5s7 2.3 7.5 6.5"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name] || icons.leaf}</svg>;
}

const validPages = ['home', 'browse', 'how', 'stories', 'about', 'dashboard'];
function readPageFromHash() {
  const page = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return validPages.includes(page) ? page : 'home';
}

function App() {
  const [currentPage, setCurrentPage] = useState(readPageFromHash);
  const [tipIndex, setTipIndex] = useState(0);
  const [donations, setDonations] = useState(sampleDonations);
  const [myActivity, setMyActivity] = useState([]);
  const [previewMode, setPreviewMode] = useState(true);
  const [user, setUser] = useState(null);
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All food');
  const [authOpen, setAuthOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loginMenuOpen, setLoginMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [listingOpen, setListingOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');
  const [newAccountRole, setNewAccountRole] = useState('ngo');
  const [notice, setNotice] = useState('');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);

  async function loadDonations() {
    try {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (city) params.set('city', city);
      const response = await fetch(`/api/donations?${params}`);
      if (!response.ok) throw new Error('API unavailable');
      const data = await response.json();
      setDonations(data.donations || []);
      setPreviewMode(false);
    } catch {
      const normalizedQuery = query.toLowerCase();
      const normalizedCity = city.toLowerCase();
      setDonations(sampleDonations.filter(item =>
        (!normalizedQuery || `${item.title} ${item.category} ${item.donorName}`.toLowerCase().includes(normalizedQuery)) &&
        (!normalizedCity || `${item.city} ${item.area}`.toLowerCase().includes(normalizedCity))
      ));
      setPreviewMode(true);
    }
  }

  async function loadMyActivity() {
    try {
      const response = await fetch('/api/donations/mine', { credentials: 'include' });
      if (!response.ok) throw new Error('Could not load activity');
      const data = await response.json();
      setMyActivity(data.donations || []);
    } catch { setMyActivity([]); }
  }

  useEffect(() => { loadDonations(); }, [query, city]);
  useEffect(() => {
    const syncPage = () => setCurrentPage(readPageFromHash());
    window.addEventListener('hashchange', syncPage);
    return () => window.removeEventListener('hashchange', syncPage);
  }, []);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [currentPage]);
  useEffect(() => {
    const timer = window.setInterval(() => setTipIndex(index => (index + 1) % 3), 4800);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(data => setUser(data.user))
      .catch(() => setUser(null));
  }, []);
  useEffect(() => {
    if (user) loadMyActivity(); else setMyActivity([]);
    if (user?.role === 'admin') loadAdminUsers(); else setAdminUsers([]);
  }, [user]);

  async function loadAdminUsers() {
    setAdminLoading(true);
    try {
      const response = await fetch('/api/admin/users', { credentials: 'include' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not load accounts.');
      setAdminUsers(data.users || []);
    } catch (error) {
      setNotice(error.message === 'Failed to fetch' ? 'Could not reach the admin API.' : error.message);
    } finally { setAdminLoading(false); }
  }

  async function setAccountActive(account) {
    try {
      const response = await fetch(`/api/admin/users/${account._id}/active`, {
        method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !account.isActive })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not update account.');
      setAdminUsers(current => current.map(item => item._id === data.user._id ? data.user : item));
      setNotice(`${data.user.name}'s account is now ${data.user.isActive ? 'active' : 'suspended'}.`);
    } catch (error) { setNotice(error.message); }
  }

  const visibleDonations = useMemo(() => donations.filter(item =>
    item.status === 'Posted' &&
    (selectedCategory === 'All food' || item.category === selectedCategory)
  ), [donations, selectedCategory]);

  async function submitAuth(event) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    setAuthError('');
    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData.entries());
    try {
      const response = await fetch(`/api/auth/${authMode === 'login' ? 'login' : 'register'}`, {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not sign in.');
      setUser(data.user);
      setAuthOpen(false);
      window.location.hash = '/dashboard';
      setNotice(`Welcome, ${data.user.name}.`);
    } catch (error) {
      const message = error.message === 'Failed to fetch' ? 'FoodLink is temporarily unavailable. Please try again.' : error.message;
      setAuthError(message);
      setNotice(message);
    } finally { setBusy(false); }
  }

  async function submitDonation(event) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    const body = Object.fromEntries(new FormData(event.currentTarget).entries());
    body.quantity = Number(body.quantity);
    try {
      const response = await fetch('/api/donations', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not post this listing.');
      setListingOpen(false);
      setNotice('Your food listing is live. Thank you for sharing it.');
      await loadDonations();
      await loadMyActivity();
    } catch (error) {
      setNotice(error.message === 'Failed to fetch' ? 'Food posting is temporarily unavailable. Please try again.' : error.message);
    } finally { setBusy(false); }
  }

  async function updateDonation(id, action, nextStatus) {
    if (!user) { setAuthMode('login'); setAuthOpen(true); return; }
    setNotice('');
    try {
      const response = await fetch(action === 'claim' ? `/api/donations/${id}/claim` : `/api/donations/${id}/status`, {
        method: 'PATCH', credentials: 'include',
        headers: nextStatus ? { 'Content-Type': 'application/json' } : {},
        ...(nextStatus ? { body: JSON.stringify({ status: nextStatus }) } : {})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Could not update this donation.');
      setNotice(action === 'claim' ? 'Donation claimed. Please coordinate pickup with the donor.' : `Status updated to ${data.donation.status}.`);
      await loadDonations();
      await loadMyActivity();
    } catch (error) {
      setNotice(error.message === 'Failed to fetch' ? 'This action is temporarily unavailable. Please try again.' : error.message);
    }
  }

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    setUser(null);
    setLogoutConfirmOpen(false);
    setAccountMenuOpen(false);
    window.location.hash = '/home';
    setNotice('You have signed out.');
  }

  function goToPage(page) {
    if (page === 'dashboard' && !user) {
      setAuthMode('login');
      setAuthOpen(true);
      return;
    }
    window.location.hash = `/${page}`;
  }

  function openRegistration(role = 'ngo') {
    setNewAccountRole(role);
    setAuthError('');
    setAuthMode('register');
    setLoginMenuOpen(false);
    setAuthOpen(true);
  }

  function handleOfferFood() {
    if (user?.role === 'donor') return setListingOpen(true);
    if (user?.role === 'ngo') return goToPage('browse');
    if (user?.role === 'admin') return goToPage('dashboard');
    openRegistration('ngo');
  }

  function handleDonateFood() {
    if (user?.role === 'donor') return setListingOpen(true);
    if (user?.role === 'ngo') return goToPage('browse');
    if (user?.role === 'admin') return goToPage('dashboard');
    openRegistration('donor');
  }

  const marketNote = [
    'Small kitchens. Big-hearted neighbours.',
    'Fresh food can travel farther than you think.',
    'Every pickup gives good food another table.'
  ][tipIndex];

  return <div className="foodlink-app" id="top">
    <div className="market-topline"><div><span className="topline-mark">✦</span><strong>GOOD FOOD, CLOSE TO HOME</strong><span className="topline-copy">Rescue more. Share better.</span></div><span className="topline-status"><i></i>{previewMode ? 'SAMPLE LISTINGS' : 'LIVE MARKET'}</span></div>
    <header className="app-nav">
      <a className="app-brand" href="#/home" aria-label="FoodLink home">
        <img className="brand-lockup" src="/images/Gemini_Generated_Image_sfq1fssfq1fssfq1.png" alt="FoodLink" />
      </a>
      <nav className="app-nav-links" aria-label="Main navigation">
        {user?.role !== 'admin' && <a className={currentPage === 'browse' ? 'active' : ''} href="#/browse">Browse Food</a>}
        <a className={currentPage === 'how' ? 'active' : ''} href="#/how">How It Works</a>
        <a className={currentPage === 'stories' ? 'active' : ''} href="#/stories">Success Stories</a>
        <a className={currentPage === 'about' ? 'active' : ''} href="#/about">About Us</a>
        {user && <a className={currentPage === 'dashboard' ? 'active' : ''} href="#/dashboard">{user.role === 'admin' ? 'Admin' : 'Dashboard'}</a>}
      </nav>
      <div className="app-nav-right">
        {user ? <div className="account-menu-wrap">
          <button className="account-menu-trigger" onClick={() => setAccountMenuOpen(open => !open)} aria-expanded={accountMenuOpen}>{user.name}<small>{user.role}</small><span aria-hidden="true">⌄</span></button>
          {accountMenuOpen && <div className="nav-dropdown"><button onClick={() => { setAccountMenuOpen(false); goToPage('dashboard'); }}>My dashboard</button><button onClick={() => { setAccountMenuOpen(false); setLogoutConfirmOpen(true); }}>Sign out</button></div>}
        </div> : <div className="login-menu-wrap">
          <button className="login-menu-trigger" onClick={() => setLoginMenuOpen(open => !open)} aria-expanded={loginMenuOpen}>Log in <span aria-hidden="true">⌄</span></button>
          {loginMenuOpen && <div className="nav-dropdown"><button onClick={() => { setLoginMenuOpen(false); setAuthError(''); setAuthMode('login'); setAuthOpen(true); }}>Log in</button><button onClick={() => openRegistration('ngo')}>Create account</button></div>}
        </div>}
        {!user && <button className="nav-register" onClick={() => openRegistration('ngo')}>NGO Register</button>}
        <button className="nav-donate" onClick={handleDonateFood}>{user?.role === 'ngo' ? 'Find Food' : user?.role === 'admin' ? 'Admin Space' : user?.role === 'donor' ? 'Offer Food' : 'Donate Food'} <Icon name="arrow" size={15}/></button>
      </div>
    </header>

    <main className={`route-view route-${currentPage}`} key={currentPage}>
      {notice && <div className="app-notice" role="status"><span></span>{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><Icon name="close" size={15}/></button></div>}

      {currentPage === 'home' && <>
      <section className="hero-dark">
        <img className="hero-background-art" src="/images/c4d22565-6319-4b37-af5d-8a9aba6666b1.webp" alt="" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-kicker"><Icon name="leaf" size={16}/> GOOD FOOD, CLOSE TO HOME</div>
          <h1>Rescue the good.<br/>Feed the community<span>!</span></h1>
          <p>{user?.role === 'donor' ? 'Share good food before it goes to waste. Nearby NGOs can arrange a pickup and get it to the people who need it.' : user?.role === 'ngo' ? 'Find surplus food from nearby kitchens, claim what your community needs, and keep every pickup organised.' : user?.role === 'admin' ? 'Keep local food donations moving. Review account activity and support the people making each handoff happen.' : 'Local kitchens share extra food. Nearby NGOs get it to people who need it. One simple handoff can make someone’s day.'}</p>
          <div className="hero-actions">{user?.role === 'donor' ? <button className="hero-primary" onClick={handleOfferFood}>Post surplus food <Icon name="arrow" size={17}/></button> : user?.role === 'admin' ? <a className="hero-primary" href="#/dashboard">Open admin tools <Icon name="arrow" size={17}/></a> : <a className="hero-primary" href="#/browse">Browse available food <Icon name="arrow" size={17}/></a>}{user?.role !== 'admin' && <a className="hero-secondary" href={user?.role === 'donor' || user?.role === 'ngo' ? '#/browse' : '#/how'}>{user?.role === 'ngo' ? 'View nearby listings' : user?.role === 'donor' ? 'See community listings' : 'How FoodLink works'}</a>}</div>
          <div className="hero-footnote"><span className="hero-footnote-dot"></span> Fresh food. Nearby people. One easy handoff.</div>
        </div>
      </section>
        <div className="market-pulse" aria-label="Live market information">
          <div className="pulse-stat"><span className="pulse-dot"></span><strong>{visibleDonations.length}</strong><small>open food listings</small></div>
          <div className="pulse-divider"></div>
          <div className="pulse-stat"><strong>{new Set(visibleDonations.map(item => item.category).filter(Boolean)).size}</strong><small>food categories today</small></div>
          <div className="pulse-divider"></div>
          <div className="pulse-stat pulse-state"><strong>{previewMode ? 'SAMPLE' : 'LIVE'}</strong><small>market status</small></div>
          <div className="market-note" aria-live="polite"><span>MARKET NOTE</span><strong key={tipIndex}>{marketNote}</strong><small>0{tipIndex + 1} / 03</small></div>
        </div>
      </>}

      {currentPage === 'browse' && <>
        <div className="page-banner"><div><span className="section-eyebrow">THE LOCAL FOOD BOARD</span><h1>Find something good<span>.</span></h1><p>Fresh listings from donors in your community.</p></div><span className="live-market"><i></i>{previewMode ? 'Sample listings' : 'Live listings'}</span></div>
      <section className="browse-section" id="browse">
        <div className="browse-heading"><div><div className="section-eyebrow">FRESH FROM THE COMMUNITY</div><h2>Good food, going places<span>.</span></h2><p>See what’s ready to share in your neighbourhood.</p></div><div className="browse-count"><strong>{String(visibleDonations.length).padStart(2, '0')}</strong><span>available<br/>today</span></div></div>
        <div className="search-toolbar"><label><Icon name="search"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search meals, produce, bakery…" aria-label="Search food listings"/></label><label><Icon name="pin"/><input value={city} onChange={event => setCity(event.target.value)} placeholder="City or neighbourhood" aria-label="Search by location"/></label><button onClick={() => { setQuery(''); setCity(''); setSelectedCategory('All food'); }}>Clear filters</button></div>
        <div className="category-filters" aria-label="Filter food by category">{['All food', 'Prepared meals', 'Fresh produce', 'Bakery', 'Dairy', 'Packaged food'].map(category => <button key={category} className={selectedCategory === category ? 'category-chip selected' : 'category-chip'} onClick={() => setSelectedCategory(category)}>{category === 'All food' ? '✦' : category === 'Prepared meals' ? '🍲' : category === 'Fresh produce' ? '🥬' : category === 'Bakery' ? '🥖' : category === 'Dairy' ? '🥛' : '📦'} <span>{category}</span></button>)}</div>
        <div className="listing-grid">
          {visibleDonations.length ? visibleDonations.map((item, index) => <article className="listing-card" key={item._id}>
            <div className={`listing-visual listing-visual-${index % 3}`}><span className="listing-category">{item.category || 'Surplus food'}</span><span className="listing-index">0{index + 1}</span><div className="listing-glyph"><Icon name={index % 2 ? 'leaf' : 'box'} size={26}/></div><span className="listing-ready"><i/> AVAILABLE</span></div>
            <div className="listing-info"><div className="listing-supplier">OFFERED BY <strong>{item.donorName || item.donor?.organization || item.donor?.name || 'Community donor'}</strong></div><h3>{item.title}</h3>{item.note && <p className="listing-note">{item.note}</p>}<div className="listing-facts"><span><Icon name="box" size={15}/>{item.quantity} {item.unit || 'portions'}</span><span><Icon name="pin" size={15}/>{item.area ? `${item.area}, ` : ''}{item.city || item.location?.city}</span></div><div className="listing-footer"><span><Icon name="clock" size={15}/>{item.pickupWindow || 'Pickup time to be confirmed'}</span>{user?.role === 'ngo' ? <button onClick={() => updateDonation(item._id, 'claim')}>Claim food <Icon name="arrow" size={14}/></button> : !user ? <button onClick={() => { setNewAccountRole('ngo'); setAuthMode('register'); setAuthOpen(true); }}>Join as NGO <Icon name="arrow" size={14}/></button> : <span className="role-hint">{user.role === 'donor' ? 'NGOs can claim' : 'Public listing'}</span>}</div></div>
          </article>) : <div className="no-listings"><Icon name="leaf" size={25}/><h3>No food matches your search.</h3><p>Try another location or clear your filters.</p><button onClick={() => { setQuery(''); setCity(''); setSelectedCategory('All food'); }}>Show all listings</button></div>}
        </div>
      </section>
      </>}

      {currentPage === 'how' && <>
        <div className="page-banner"><div><span className="section-eyebrow">GOOD FOOD, GOOD NEIGHBOURS</span><h1>Three steps. More meals<span>.</span></h1><p>A simple handoff helps food reach the people who need it.</p></div><span className="how-badge"><Icon name="heart" size={17}/> Share the good</span></div>
      <section className="how-section" id="how">
        <div className="how-intro"><div className="section-eyebrow">A SIMPLE HANDOFF</div><h2>From extra<br/>to essential.</h2><p>FoodLink gives surplus food a clear next step—so it can reach a community table instead of a bin.</p><button className="how-link" onClick={handleOfferFood}>{user?.role === 'donor' ? 'Post surplus food' : user?.role === 'ngo' ? 'Browse food' : user?.role === 'admin' ? 'Open admin space' : 'Join the network'} <Icon name="arrow" size={15}/></button></div>
        <div className="how-steps"><article><span>01</span><div><h3>Donors post surplus</h3><p>Share what’s available, how much there is and when it can be collected.</p></div><Icon name="arrow" size={18}/></article><article><span>02</span><div><h3>NGOs claim nearby food</h3><p>Search by location and reserve a donation that fits the community’s needs.</p></div><Icon name="arrow" size={18}/></article><article><span>03</span><div><h3>Every handoff is tracked</h3><p>Follow the donation from Posted to Claimed, Picked Up and Delivered.</p></div><Icon name="check" size={18}/></article></div>
      </section>
      </>}

      {currentPage === 'stories' && <section className="content-page stories-page"><div className="page-banner"><div><span className="section-eyebrow">THE FOODLINK JOURNEY</span><h1>Good food makes a good story<span>.</span></h1><p>Each listing can move through a clear, trackable handoff.</p></div></div><div className="story-cards"><article><span>01 · SHARED</span><h2>A donor posts fresh surplus</h2><p>Food gets listed with a pickup time and location, ready for a nearby community group.</p></article><article><span>02 · CLAIMED</span><h2>An NGO reserves a pickup</h2><p>The team claims the listing so everyone knows who is collecting it.</p></article><article><span>03 · DELIVERED</span><h2>The handoff is completed</h2><p>Pickup progress is updated until the food reaches its destination.</p></article></div></section>}

      {currentPage === 'about' && <section className="content-page about-page"><div className="page-banner"><div><span className="section-eyebrow">ABOUT FOODLINK</span><h1>Less waste. More shared meals<span>.</span></h1><p>FoodLink brings local food donors and community organisations together in one simple place.</p></div></div><div className="about-panel"><div><span className="section-eyebrow">ONE LOCAL NETWORK</span><h2>Make a good handoff easier.</h2><p>Donors share surplus food. NGOs find nearby listings, arrange pickup and update delivery progress. Each account gets tools for its own role.</p></div><div className="about-roles"><article><strong>Donors</strong><span>Post food and follow its status.</span></article><article><strong>NGOs</strong><span>Browse, claim and track pickups.</span></article></div></div></section>}

      {currentPage === 'dashboard' && (user ? (
      <section className="dashboard-section" id="dashboard"><div className="section-eyebrow">YOUR FOODLINK</div><div className="dashboard-heading"><div><h2>{user.role === 'ngo' ? 'NGO workspace' : user.role === 'donor' ? 'Donor workspace' : 'Admin control room'}<span>.</span></h2><p>{user.role === 'ngo' ? 'Browse public listings and manage the food your NGO has claimed.' : user.role === 'donor' ? 'Post surplus food and track the listings you have shared.' : 'Manage member accounts and monitor donation activity.'}</p></div>{user.role === 'donor' && <button className="nav-donate" onClick={() => setListingOpen(true)}>Post surplus food <Icon name="arrow" size={15}/></button>}</div>{myActivity.length ? <div className="activity-list">{myActivity.map(item => <article className="activity-row" key={item._id}><div className="activity-icon"><Icon name="box" size={18}/></div><div className="activity-copy"><strong>{item.title}</strong><span>{item.quantity} {item.unit} · {item.city}{item.area ? `, ${item.area}` : ''}</span></div><span className={`status-tag status-${item.status.toLowerCase().replaceAll(' ', '-')}`}>{item.status}</span>{(user.role === 'ngo' || user.role === 'admin') && item.status === 'Claimed' && <button className="status-action" onClick={() => updateDonation(item._id, 'status', 'Picked Up')}>Mark picked up <Icon name="arrow" size={14}/></button>}{(user.role === 'ngo' || user.role === 'admin') && item.status === 'Picked Up' && <button className="status-action" onClick={() => updateDonation(item._id, 'status', 'Delivered')}>Mark delivered <Icon name="check" size={14}/></button>}</article>)}</div> : <div className="empty-activity">{user.role === 'donor' ? 'You have not posted any food yet. Your listings will appear here.' : user.role === 'ngo' ? 'Your NGO has not claimed any food yet. Claimed pickups will appear here.' : 'No donation activity to show yet.'}</div>}{user.role === 'admin' && <div className="admin-users"><div className="admin-users-heading"><div><div className="section-eyebrow">ACCOUNT ACCESS</div><h3>Members</h3></div><button className="admin-refresh" onClick={loadAdminUsers} disabled={adminLoading}>{adminLoading ? 'Loading…' : 'Refresh'}</button></div>{adminLoading ? <div className="empty-activity">Loading member accounts…</div> : adminUsers.length ? <div className="admin-account-list">{adminUsers.map(account => <article className="admin-account-row" key={account._id}><div className="admin-account-avatar"><Icon name="user" size={17}/></div><div className="admin-account-copy"><strong>{account.name}</strong><span>{account.email}{account.organization ? ` · ${account.organization}` : ''}</span></div><span className={`admin-role-badge role-${account.role}`}>{account.role}</span><span className={`admin-state ${account.isActive ? 'is-active' : 'is-suspended'}`}>{account.isActive ? 'Active' : 'Suspended'}</span><button className="admin-toggle" disabled={String(account._id) === String(user.id)} onClick={() => setAccountActive(account)}>{account.isActive ? 'Suspend' : 'Restore'}</button></article>)}</div> : <div className="empty-activity">No member accounts found.</div>}</div>}</section>
      ) : <section className="dashboard-gate"><span className="gate-icon"><Icon name="user" size={25}/></span><div className="section-eyebrow">YOUR FOODLINK SPACE</div><h1>Your dashboard is waiting<span>.</span></h1><p>Log in to see your pickups, shared food or admin tools.</p><button className="nav-donate" onClick={() => { setAuthMode('login'); setAuthOpen(true); }}>Log in to continue <Icon name="arrow" size={15}/></button></section>)}
    </main>

    {logoutConfirmOpen && <div className="modal-overlay" onMouseDown={event => event.target === event.currentTarget && setLogoutConfirmOpen(false)}><section className="auth-modal signout-modal" role="dialog" aria-modal="true" aria-labelledby="signout-heading"><button className="modal-x" onClick={() => setLogoutConfirmOpen(false)} aria-label="Close"><Icon name="close"/></button><div className="modal-eyebrow">FOODLINK ACCOUNT</div><h2 id="signout-heading">Sign out?</h2><p>You can sign back in whenever you’re ready.</p><div className="signout-actions"><button className="signout-cancel" onClick={() => setLogoutConfirmOpen(false)}>Stay signed in</button><button className="signout-confirm" onClick={signOut}>Sign out</button></div></section></div>}

    {authOpen && <div className="modal-overlay" onMouseDown={event => event.target === event.currentTarget && setAuthOpen(false)}><section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-heading"><button className="modal-x" onClick={() => setAuthOpen(false)} aria-label="Close"><Icon name="close"/></button><div className="modal-eyebrow">JOIN FOODLINK</div><h2 id="auth-heading">{authMode === 'login' ? 'Welcome back.' : 'Make good food count.'}</h2><p>{authMode === 'login' ? 'Sign in to manage your FoodLink activity.' : 'Create an account as a donor or NGO.'}</p><form onSubmit={submitAuth} className="auth-form">{authMode === 'register' && <><label>Your name<input name="name" required minLength="2" placeholder="Your full name"/></label><label>Account type<select name="role" value={newAccountRole} onChange={event => setNewAccountRole(event.target.value)}><option value="ngo">NGO — collect food for your community</option><option value="donor">Donor — share surplus food</option></select></label>{newAccountRole === 'ngo' && <label>NGO or group name<input name="organization" maxLength="120" placeholder="Your organisation name (optional)"/></label>}</>}<label>Email<input name="email" type="email" required autoComplete="email" placeholder="you@example.org"/></label><label>Password<input name="password" type="password" required minLength="8" autoComplete={authMode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 8 characters"/></label>{authError && <div className="auth-error" role="alert">{authError}</div>}<button className="auth-submit" disabled={busy}>{busy ? 'Please wait…' : authMode === 'login' ? 'Log in' : 'Create account'} <Icon name="arrow" size={15}/></button></form><div className="auth-switch">{authMode === 'login' ? 'New to FoodLink?' : 'Already have an account?'} <button onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>{authMode === 'login' ? 'Create account' : 'Log in'}</button></div></section></div>}

    {listingOpen && <div className="modal-overlay" onMouseDown={event => event.target === event.currentTarget && setListingOpen(false)}><section className="auth-modal donation-modal" role="dialog" aria-modal="true" aria-labelledby="donation-heading"><button className="modal-x" onClick={() => setListingOpen(false)} aria-label="Close"><Icon name="close"/></button><div className="modal-eyebrow">DONOR WORKSPACE</div><h2 id="donation-heading">Share what’s good.</h2><p>Add the details an NGO needs to arrange a safe pickup.</p><form onSubmit={submitDonation} className="auth-form"><label>Food name<input name="title" required maxLength="120" placeholder="Vegetable pulao boxes"/></label><div className="form-pair"><label>Category<select name="category"><option>Prepared meals</option><option>Fresh produce</option><option>Bakery</option><option>Dairy</option><option>Packaged food</option><option>Other</option></select></label><label>Quantity<input name="quantity" type="number" min="1" required placeholder="24"/></label></div><div className="form-pair"><label>Unit<input name="unit" required placeholder="meal boxes"/></label><label>City<input name="city" required placeholder="Navi Mumbai"/></label></div><div className="form-pair"><label>Pickup area<input name="area" maxLength="100" placeholder="Vashi"/></label><label>Pickup window<input name="pickupWindow" required placeholder="Today, 2–5 pm"/></label></div><label>Handling notes<textarea name="note" rows="3" maxLength="500" placeholder="Packaging or pickup details"/></label><button className="auth-submit" disabled={busy}>{busy ? 'Posting…' : 'Post food listing'} <Icon name="arrow" size={15}/></button></form></section></div>}
  </div>;
}

export default App;
