import React, { useState, useEffect } from 'react';
import {
  Droplets, Heart, History, MapPin, Search,
  Settings, LogOut, Plus, AlertCircle, CheckCircle, Clock, ArrowRight,
  Bell, X, Info, Activity, TrendingUp, TrendingDown, ShieldCheck, Database,
  Edit3, User, Calendar
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useSocket } from '../hooks/useSocket';
import api from '../services/api';

const Dashboard = () => {
  const { user, setUser, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [notifications, setNotifications] = useState([]);
  const socket = useSocket(user?.id); // Initialize socket with user ID

  useEffect(() => {
    if (socket) {
      socket.on('new_sos_request', (data) => {
        setNotifications(prev => [{
          id: Date.now(),
          type: 'general',
          ...data
        }, ...prev]);
      });

      socket.on('emergency_alert', (data) => {
        setNotifications(prev => [{
          id: Date.now(),
          type: 'emergency',
          ...data
        }, ...prev]);

        // Play subtle sound if possible
        try {
          const audio = new Audio('/alert.mp3');
          audio.play().catch(() => {});
        } catch (err) {
          console.warn('Audio play blocked');
        }
      });

      return () => {
        socket.off('new_sos_request');
        socket.off('emergency_alert');
        socket.off('donation_verified');
      };
    }
  }, [socket, user?.id, setUser]);

  useEffect(() => {
    if (socket) {
      socket.on('donation_verified', (data) => {
        // Update local reward points
        setUser(prev => ({
          ...prev,
          reward_points: (prev.reward_points || 0) + data.reward_points
        }));

        setNotifications(prev => [{
          id: Date.now(),
          type: 'reward',
          title: 'Life Saved! ❤️',
          message: data.message,
          points: data.reward_points
        }, ...prev]);
      });

      return () => socket.off('donation_verified');
    }
  }, [socket, setUser]);

  const removeNotification = (id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      <div className="fixed top-6 right-6 z-[100] space-y-4 w-96 pointer-events-none">
        {notifications.map((notif) => (
          <div
            key={notif.id}
            className={`p-4 rounded-lg shadow-lg border pointer-events-auto bg-white border-emerald-100 text-emerald-900`}
          >
            <div className="flex gap-4">
              <div className="p-2 rounded-md bg-emerald-100 h-fit">
                <Bell className="text-emerald-600" size={20} />
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-bold text-xs uppercase tracking-tight text-emerald-600">
                    Notification
                  </h4>
                  <button onClick={() => removeNotification(notif.id)} className="text-gray-400 hover:text-gray-600">
                    <X size={16} />
                  </button>
                </div>
                <p className="text-sm font-semibold">{notif.title || `Blood Needed: ${notif.blood_group}`}</p>
                <p className="text-xs text-gray-600 mt-1">
                  {notif.message || `${notif.hospital_name} is requesting ${notif.blood_group}.`}
                </p>
                <div className="mt-3 flex gap-2">
                  <button
                    onClick={() => {
                      setActiveTab(user?.role === 'donor' ? 'overview' : 'active-requests');
                      removeNotification(notif.id);
                    }}
                    className="px-3 py-1.5 bg-emerald-600 text-white rounded text-xs font-bold hover:bg-emerald-700"
                  >
                    View
                  </button>
                  <button
                    onClick={() => removeNotification(notif.id)}
                    className="px-3 py-1.5 rounded text-xs font-bold text-gray-500 hover:bg-gray-100"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <aside className="w-64 bg-emerald-800 text-white hidden md:flex flex-col fixed h-full z-50">
        <div className="p-6 flex items-center gap-2 border-b border-emerald-700">
          <Droplets className="text-white w-8 h-8" />
          <span className="text-xl font-bold uppercase tracking-wider">BloodLife</span>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {user?.role === 'donor' ? (
            <>
              <NavItem icon={Search} label="Find Blood" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
              <NavItem icon={Clock} label="My Bookings" active={activeTab === 'bookings'} onClick={() => setActiveTab('bookings')} />
              <NavItem icon={History} label="History" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
            </>
          ) : (
            <>
              <NavItem icon={Droplets} label="Blood Stock" active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} />
              <NavItem icon={Plus} label="New SOS Request" active={activeTab === 'new-request'} onClick={() => setActiveTab('new-request')} />
              <NavItem icon={AlertCircle} label="Active Requests" active={activeTab === 'active-requests'} onClick={() => setActiveTab('active-requests')} />
              <NavItem icon={CheckCircle} label="Verify Donations" active={activeTab === 'verify'} onClick={() => setActiveTab('verify')} />
            </>
          )}
        </nav>

        <div className="p-4 border-t border-emerald-700">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 text-emerald-100 hover:text-white hover:bg-emerald-700 rounded transition-colors"
          >
            <LogOut className="w-5 h-5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome, {user?.name}</h1>
            <p className="text-gray-500 text-sm">{user?.role === 'donor' ? 'Ready to save a life today?' : 'Managing hospital requests'}</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-bold text-gray-900">{user?.role === 'donor' ? `${user?.reward_points || 0} Points` : 'Stock Active'}</span>
              <span className="text-xs text-gray-500">{user?.city}</span>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 font-bold border border-emerald-200">
              {user?.name?.[0]}
            </div>
          </div>
        </header>

        {user?.role === 'donor' ? <DonorContent activeTab={activeTab} socket={socket} /> : <HospitalContent activeTab={activeTab} socket={socket} />}
      </main>
    </div>
  );
};

// Sub-components
const NavItem = ({ icon: Icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded text-sm transition-colors ${
      active ? 'bg-emerald-700 text-white font-bold' : 'text-emerald-100 hover:bg-emerald-700'
    }`}
  >
    <Icon className="w-4 h-4" /> {label}
  </button>
);

const DonorContent = ({ activeTab }) => {
  const [requests, setRequests] = useState([]);
  const [history, setHistory] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);

  useEffect(() => {
    if (activeTab === 'overview') fetchRequests();
    if (activeTab === 'bookings') fetchMyBookings();
    if (activeTab === 'history') fetchHistory();
  }, [activeTab]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/requests');
      setRequests(res.data.data.requests);
    } catch (error) {
      console.error('Fetch requests failed', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyBookings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/bookings/my');
      setBookings(res.data.data.bookings);
    } catch (error) {
      console.error('Fetch bookings failed', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const res = await api.get('/donations/my-history');
      setHistory(res.data.data.donations);
    } catch (error) {
      console.error('Fetch history failed', error);
    } finally {
      setLoading(false);
    }
  };

  if (activeTab === 'overview') {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-emerald-600 p-6 rounded-2xl text-white shadow-xl shadow-emerald-100 flex items-center justify-between">
            <div>
              <p className="text-emerald-100 text-sm font-medium">SOS Alerts Near You</p>
              <h3 className="text-3xl font-bold">{requests.length}</h3>
            </div>
            <div className="bg-white/20 p-3 rounded-xl"><MapPin /></div>
          </div>
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">Impact Points</p>
              <h3 className="text-3xl font-bold text-gray-900">250</h3>
            </div>
            <div className="bg-emerald-50 p-3 rounded-xl text-emerald-600"><Heart className="fill-current" /></div>
          </div>
        </div>

        <h2 className="text-xl font-bold text-gray-900 mt-12 flex items-center gap-2">
          <AlertCircle className="text-emerald-500" /> Nearby Urgent Requests
        </h2>

        {loading ? <p className="animate-pulse text-emerald-600">Searching for live alerts...</p> : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {requests.map(req => (
              <div
                key={req.id}
                className="bg-white p-6 rounded border border-gray-200 shadow-sm"
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${
                      req.urgency === 'critical' ? 'bg-emerald-900 text-white' : 'bg-emerald-600 text-white'
                    }`}>
                      {req.urgency}
                    </span>
                    <h4 className="text-lg font-bold text-gray-900 mt-2">{req.hospital_name}</h4>
                    <p className="text-gray-600 text-sm flex items-center gap-1"><MapPin className="w-3 h-3" /> {req.city}</p>
                  </div>
                  <div className="bg-emerald-600 text-white w-10 h-10 rounded flex items-center justify-center font-bold text-lg">
                    {req.blood_group}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                   <p className="text-xs text-gray-500">Units Needed: {req.units_needed}</p>
                   <button
                    onClick={() => setSelectedRequest(req)}
                    className="px-4 py-2 bg-emerald-600 text-white rounded text-sm font-bold hover:bg-emerald-700"
                   >
                     Book Now
                   </button>
                </div>
              </div>
            ))}
            {requests.length === 0 && <p className="text-gray-400 col-span-2 text-center py-12 bg-white rounded-2xl border border-dashed border-gray-200">No active SOS alerts in your region. You're set!</p>}
          </div>
        )}

        {selectedRequest && <BookingModal request={selectedRequest} onClose={() => setSelectedRequest(null)} />}
      </div>
    );
  }

  if (activeTab === 'bookings') {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Your Scheduled Donations</h2>
        <div className="grid grid-cols-1 gap-4">
          {bookings.map(book => (
            <div key={book.id} className="bg-white p-6 rounded-2xl border border-emerald-100 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                   <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">{book.hospital_name}</h4>
                  <p className="text-sm text-gray-500">{new Date(book.start_time).toLocaleString()}</p>
                </div>
              </div>
              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                book.status === 'completed' ? 'bg-emerald-600 text-white' : book.status === 'confirmed' ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-600'
              }`}>
                {book.status}
              </span>
            </div>
          ))}
          {bookings.length === 0 && <p className="text-gray-500 italic p-12 text-center bg-white rounded-3xl border border-dashed border-gray-200">No upcoming donations scheduled.</p>}
        </div>
      </div>
    );
  }

  if (activeTab === 'history') {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-gray-900">Your Impact Journey</h2>
        <div className="grid grid-cols-1 gap-4">
           {history.map(item => (
              <div key={item.id} className="bg-white p-6 rounded-3xl border border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                   <div className="w-12 h-12 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                      <Heart className="w-6 h-6 fill-emerald-600" />
                   </div>
                   <div>
                      <h4 className="font-bold text-gray-900">{item.hospital_name || 'Direct Donation'}</h4>
                      <p className="text-sm text-gray-500">{new Date(item.donation_date).toLocaleDateString()} • {item.units_donated} Unit</p>
                   </div>
                </div>
                <div className="text-right">
                   <span className="text-xs font-black text-emerald-600 tracking-tighter bg-emerald-50 px-2 py-1 rounded-md border border-emerald-100">+50 PTS</span>
                </div>
              </div>
           ))}
           {history.length === 0 && <p className="text-gray-400 text-center p-12 bg-white rounded-3xl border border-dashed border-gray-200">No donation history recorded yet. Your journey begins here.</p>}
        </div>
      </div>
    );
  }

  return <div className="p-12 text-center text-gray-400">Section coming soon...</div>;
};

const BookingModal = ({ request, onClose }) => {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSlots = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/bookings/slots/${request.id}`);
        setSlots(res.data.data.slots);
      } catch (error) {
        console.error('Fetch slots failed', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSlots();
  }, [request]);

  const handleBook = async (slotId) => {
    try {
      await api.post('/bookings', { slot_id: slotId });
      alert('Successful! You have booked your donation slot. Please arrive on time.');
      onClose();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to book slot');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden"
      >
        <div className="bg-emerald-600 p-8 text-white relative">
           <Droplets className="absolute right-8 top-8 w-12 h-12 opacity-20" />
           <h3 className="text-2xl font-bold mb-1">Schedule Donation</h3>
           <p className="text-emerald-100 text-sm">at {request.hospital_name}</p>
        </div>

        <div className="p-8">
          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Available Slots (Next 2 Hours)</p>
          <div className="space-y-3">
             {loading ? <p className="text-gray-400 italic">Loading slots...</p> : slots.map(slot => (
               <button
                key={slot.id}
                onClick={() => handleBook(slot.id)}
                className="w-full p-4 border border-gray-100 rounded-2xl flex items-center justify-between hover:border-emerald-500 hover:bg-emerald-50 transition-all group"
               >
                 <div className="text-left">
                   <p className="font-bold text-gray-900 group-hover:text-emerald-600">
                    {new Date(slot.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                   </p>
                   <p className="text-xs text-gray-400">Limited Capacity</p>
                 </div>
                 <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-emerald-600 group-hover:translate-x-1 transition-all" />
               </button>
             ))}
             {!loading && slots.length === 0 && <p className="text-gray-400 italic">No slots currently available for this request.</p>}
          </div>

          <button onClick={onClose} className="w-full mt-6 py-4 text-gray-400 font-bold hover:text-gray-600 transition-colors">
            Cancel
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const HospitalContent = ({ activeTab, socket }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [formData, setFormData] = useState({
    blood_group: 'O+',
    units_needed: 1,
    urgency: 'routine',
    contact_number: '',
    additional_info: ''
  });

  const { user } = useAuth();

  useEffect(() => {
    if (activeTab === 'active-requests') fetchMyRequests();
  }, [activeTab]);

  const fetchMyRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/requests/my');
      setRequests(res.data.data.requests);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const payload = {
        ...formData,
        hospital_name: user.name,
        hospital_address: user.address,
        city: user.city,
        state: user.state,
        latitude: user.latitude,
        longitude: user.longitude
      };
      await api.post('/requests', payload);
      setFormData({ blood_group: 'O+', units_needed: 1, urgency: 'routine', contact_number: '', additional_info: '' });
      fetchMyRequests();
      alert('SOS Request created and compatible donors notified!');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create request');
    } finally {
      setIsCreating(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this SOS request?')) return;
    try {
      await api.delete(`/requests/${id}`);
      fetchMyRequests();
    } catch (error) {
      alert('Failed to delete request');
    }
  };

  if (activeTab === 'overview') {
    return <StockDashboard socket={socket} />;
  }

  if (activeTab === 'new-request') {
    return (
      <div className="max-w-2xl mx-auto bg-white p-8 rounded-3xl border border-gray-100 shadow-xl shadow-gray-100/50">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
          <Plus className="text-emerald-500" /> Create New SOS Call
        </h2>
        <form onSubmit={handleCreateRequest} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Blood Group Needed</label>
              <select
                value={formData.blood_group}
                onChange={(e) => setFormData({...formData, blood_group: e.target.value})}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Units Required</label>
              <input
                type="number" min="1"
                value={formData.units_needed}
                onChange={(e) => setFormData({...formData, units_needed: e.target.value})}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Urgency Level</label>
            <div className="flex gap-4">
              {['routine', 'urgent', 'critical'].map(level => (
                <button
                  key={level} type="button"
                  onClick={() => setFormData({...formData, urgency: level})}
                  className={`flex-1 py-3 rounded-xl text-sm font-bold capitalize transition-all border ${
                    formData.urgency === level
                    ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg'
                    : 'bg-white border-gray-100 text-gray-500 hover:bg-gray-50'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Emergency Contact</label>
            <input
              type="text" required
              value={formData.contact_number}
              onChange={(e) => setFormData({...formData, contact_number: e.target.value})}
              placeholder="Primary POC Number"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Additional Instructions</label>
            <textarea
              value={formData.additional_info}
              onChange={(e) => setFormData({...formData, additional_info: e.target.value})}
              placeholder="Patient details or specific hospital wing..."
              className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 min-h-[100px]"
            />
          </div>

          <button
            type="submit"
            disabled={isCreating}
            className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold text-lg hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 disabled:opacity-50"
          >
            {isCreating ? 'Broadcasting SOS...' : 'BroadCast SOS Now'}
          </button>
        </form>
      </div>
    );
  }

  if (activeTab === 'verify') {
    return <VerifyDonations />;
  }

  if (activeTab === 'active-requests') {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900">Active SOS Broadcasts</h2>
          <div className="flex bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest animate-pulse">
            Monitoring Active
          </div>
        </div>

        {loading ? <p>Loading requests...</p> : (
          <div className="grid grid-cols-1 gap-4">
            {requests.length === 0 && (
              <div className="bg-white p-12 text-center rounded-3xl border border-dashed border-gray-200">
                 <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                 <p className="text-gray-500 font-medium">No active SOS calls found for your hospital.</p>
              </div>
            )}
            {requests.map(req => (
              <div key={req.id} className="bg-white p-6 rounded-2xl border border-gray-100 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex flex-col items-center justify-center border border-emerald-100">
                    <span className="text-xs font-bold leading-none">TYPE</span>
                    <span className="text-2xl font-black">{req.blood_group}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-tighter ${
                        req.urgency === 'critical' ? 'bg-emerald-900 text-white' : 'bg-emerald-100 text-emerald-600'
                      }`}>
                        {req.urgency}
                      </span>
                      <span className="text-xs text-gray-400 font-medium">Posted {new Date(req.created_at).toLocaleDateString()}</span>
                    </div>
                    <h4 className="font-bold text-gray-900">{req.units_needed} Units Required</h4>
                    <p className="text-sm text-gray-500">{req.city}, {req.state}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <p className="text-xs font-bold text-emerald-600 uppercase">Donors Match</p>
                    <p className="text-xl font-bold text-gray-900">12 Nearby</p>
                  </div>
                   <button
                    onClick={() => handleDelete(req.id)}
                    className="p-3 text-gray-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-all"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return null;
};

const StockDashboard = ({ socket }) => {
  const { user } = useAuth();
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingGroup, setEditingGroup] = useState(null);
  const [newUnits, setNewUnits] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [justUpdated, setJustUpdated] = useState(null);

  const fetchStock = async () => {
    try {
      setLoading(true);
      const res = await api.get('/stock');
      const stockData = res.data.data?.stock || [];
      setStock(Array.isArray(stockData) ? stockData : []);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error fetching stock:', err);
      setStock([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStock();

    if (socket) {
      socket.on('stock_updated', (data) => {
        setStock(prev => {
          const currentStock = Array.isArray(prev) ? prev : [];
          return currentStock.map(item =>
            item.blood_group === data.blood_group
              ? { ...item, current_units: data.current_units || item.current_units }
              : item
          );
        });
        setJustUpdated(data.blood_group);
        setLastUpdated(new Date());
        setTimeout(() => setJustUpdated(null), 3000);
      });

      return () => socket.off('stock_updated');
    }
  }, [socket]);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await api.put('/stock', {
        blood_group: editingGroup,
        current_units: parseInt(newUnits)
      });
      setEditingGroup(null);
      setNewUnits('');
      fetchStock();
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Blood Inventory</h2>
          <p className="text-gray-500 font-medium mt-1">Medical Resource Management <span className="mx-2">•</span> <span className="text-emerald-600 font-bold">Live Status</span></p>
        </div>
        <div className="flex items-center gap-6 px-6 py-3 bg-emerald-50 rounded-lg border border-emerald-100">
           <div className="text-right">
             <div className="flex items-center gap-2 justify-end mb-0.5">
               <span className="relative flex h-2 w-2">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                 <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
               </span>
               <p className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Connected</p>
             </div>
             <p className="text-xs text-emerald-900/60 font-bold">Refreshed: {lastUpdated?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
           </div>
           <Activity className="text-emerald-600" size={24} />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-48 bg-gray-50 animate-pulse rounded-2xl border border-gray-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stock.map(item => {
            const units = item.current_units || 0;
            const isLow = units < 15;
            const updated = justUpdated === item.blood_group;

            return (
              <div
                key={item.blood_group}
                className={`group relative overflow-hidden bg-white rounded-2xl border-2 transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                  updated ? 'border-emerald-500 shadow-emerald-500/10' :
                  isLow ? 'border-emerald-400 bg-emerald-50/10' : 'border-gray-50 hover:border-emerald-200 shadow-sm'
                }`}
              >
                {/* Status Bar - Pure Emerald Theme */}
                <div className={`absolute top-0 left-0 right-0 h-1.5 ${
                  isLow ? 'bg-emerald-400 opacity-60' : 'bg-emerald-600'
                }`} />

                <div className="p-6">
                  <div className="flex justify-between items-start mb-6">
                    <div className="relative">
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center font-black text-2xl shadow-lg transform transition-transform group-hover:scale-110 ${
                        isLow ? 'bg-emerald-500 text-white shadow-emerald-100' :
                        'bg-emerald-700 text-white shadow-emerald-200'
                      }`}>
                        {item.blood_group}
                      </div>
                      {updated && (
                        <div className="absolute -top-2 -right-2 w-5 h-5 bg-white border-2 border-emerald-500 rounded-full flex items-center justify-center animate-bounce">
                          <CheckCircle size={12} className="text-emerald-500" />
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        setEditingGroup(item.blood_group);
                        setNewUnits(units);
                      }}
                      className="p-2.5 bg-gray-50 hover:bg-emerald-700 rounded-lg text-gray-400 hover:text-white transition-all transform active:scale-95 shadow-sm"
                    >
                      <Edit3 size={16} />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between items-baseline mb-1.5">
                        <span className="text-[11px] font-black text-gray-400 uppercase tracking-wider">Volume Available</span>
                        <div className="flex items-baseline gap-1">
                          <span className={`text-2xl font-black ${
                            isLow ? 'text-emerald-600' : 'text-emerald-900'
                          }`}>
                            {units}
                          </span>
                          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tighter">Units</span>
                        </div>
                      </div>

                      <div className="h-3 bg-gray-100 rounded-full p-0.5 overflow-hidden border border-gray-50">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ease-out ${
                            isLow ? 'bg-emerald-400' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${Math.min((units / 50) * 100, 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-50">
                      {isLow ? (
                        <div className="flex items-center gap-2 px-2.5 py-1 bg-emerald-50 rounded-full text-emerald-700 border border-emerald-100">
                           <Activity size={14} className="animate-pulse" />
                           <span className="text-[10px] font-black uppercase tracking-tight italic">Low Volume</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 px-2.5 py-1 bg-emerald-100/50 rounded-full text-emerald-800 border border-emerald-200">
                          <CheckCircle size={14} />
                          <span className="text-[10px] font-black uppercase tracking-tight">Stock Healthy</span>
                        </div>
                      )}

                      <div className="flex -space-x-1.5">
                        {[1, 2, 3].map(i => (
                          <div key={i} className="w-5 h-5 rounded-full border-2 border-white bg-emerald-100 shadow-sm" />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {updated && (
                  <div className="absolute inset-0 bg-emerald-500/10 backdrop-blur-[1px] flex items-center justify-center pointer-events-none transition-opacity duration-500">
                    <div className="bg-white px-4 py-2 rounded-full shadow-lg border border-emerald-100 flex items-center gap-2 transform -translate-y-4 animate-in slide-in-from-bottom duration-300">
                      <TrendingUp size={14} className="text-emerald-600" />
                      <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">Inventory Refreshed</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editingGroup && (
        <div className="fixed inset-0 bg-gray-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl overflow-hidden shadow-2xl w-full max-w-md border border-white/20 transform transition-all animate-in fade-in zoom-in duration-200">
            <div className="bg-emerald-900 p-8 text-center relative overflow-hidden">
              <div className="absolute -top-10 -right-10 text-emerald-800 opacity-20">
                 <Droplets size={160} />
              </div>
              <div className="relative z-10">
                <div className="w-20 h-20 bg-emerald-700 text-white rounded-2xl flex items-center justify-center text-4xl font-black mx-auto mb-4 shadow-xl ring-4 ring-emerald-800 transition-transform hover:scale-105">
                  {editingGroup}
                </div>
                <h3 className="text-2xl font-black text-white tracking-tight text-center">Update Inventory</h3>
                <p className="text-emerald-200/60 text-sm mt-1 font-medium text-center">Hospital Stock Protocol 4.0</p>
              </div>
            </div>

            <div className="p-8">
              <form onSubmit={handleUpdate}>
                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between items-center mb-2.5">
                      <span className="text-xs font-black text-gray-400 uppercase tracking-widest">New Volume (ml)</span>
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100">Live Sync</span>
                    </div>
                    <div className="relative group">
                      <input
                        type="number"
                        value={newUnits}
                        onChange={(e) => setNewUnits(e.target.value)}
                        className="w-full px-6 py-6 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:border-emerald-500 focus:bg-white focus:ring-8 focus:ring-emerald-500/5 transition-all outline-none font-black text-4xl text-emerald-950 shadow-inner"
                        autoFocus
                        placeholder="0"
                      />
                      <div className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-300 font-black text-xl pointer-events-none group-focus-within:text-emerald-400/30 transition-colors uppercase tracking-widest">
                        ml
                      </div>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-3 font-medium text-center italic">Changes are logged for audit trail under {user?.name}</p>
                  </div>
                </div>

                <div className="flex gap-4 mt-8">
                  <button
                    type="button"
                    onClick={() => setEditingGroup(null)}
                    className="flex-1 py-4 text-gray-500 font-black rounded-2xl hover:bg-gray-100 transition-all uppercase tracking-widest text-xs border border-transparent active:scale-95"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-4 bg-emerald-700 text-white font-black rounded-2xl hover:bg-emerald-800 transition-all uppercase tracking-widest text-xs shadow-xl shadow-emerald-700/20 active:scale-95"
                  >
                    Update Stock
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const VerifyDonations = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        setLoading(true);
        const res = await api.get('/bookings/pending-verification');
        setBookings(res.data.data?.bookings || []);
      } catch (err) {
        console.error('Error fetching pending verifications:', err);
        setBookings([]);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const handleVerify = async (bookingId) => {
    try {
      if (!window.confirm('Are you sure you want to verify this donation?')) return;
      await api.post('/donations/verify', { booking_id: bookingId });
      setBookings(prev => prev.filter(b => b.id !== bookingId));
    } catch (err) {
      alert(err.response?.data?.message || 'Verification failed');
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Donation Queue</h2>
        <p className="text-gray-500 text-sm">Verify donor arrivals and complete verification</p>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 animate-pulse rounded border border-gray-200" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {bookings.map((book) => (
            <div
              key={book.id}
              className="bg-white p-6 rounded border border-gray-200 flex flex-col md:flex-row items-center justify-between shadow-sm hover:border-emerald-200 transition-colors"
            >
              <div className="flex items-center gap-6 w-full md:w-auto mb-4 md:mb-0">
                <div className="w-12 h-12 bg-emerald-50 rounded flex items-center justify-center text-emerald-700">
                  <User size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900">{book.donor_name || 'Donor'}</h4>
                  <div className="flex flex-wrap items-center gap-4 mt-1">
                    <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded uppercase">
                      Group {book.requested_group}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-gray-500 uppercase">
                      <Calendar size={12} className="text-emerald-600" />
                      {new Date(book.start_time).toLocaleDateString()}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] font-bold text-gray-500 uppercase">
                      <Clock size={12} className="text-emerald-600" />
                      {new Date(book.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 w-full md:w-auto">
                <button
                   onClick={() => handleVerify(book.id)}
                   className="flex-1 md:flex-none px-6 py-2.5 bg-emerald-700 text-white rounded text-xs font-bold uppercase tracking-widest hover:bg-emerald-800 transition-colors shadow-lg shadow-emerald-700/10"
                >
                  Verify Arrival
                </button>
              </div>
            </div>
          ))}
          {bookings.length === 0 && (
            <div className="text-center py-20 bg-white rounded border border-dashed border-gray-200">
              <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="text-gray-200" size={32} />
              </div>
              <p className="text-gray-400 font-bold text-sm">No donations pending verification</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
