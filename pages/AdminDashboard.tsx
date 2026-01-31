
import React, { useState, useMemo, useRef } from 'react';
import { 
  FileText, Share2, MapPin, MessageCircle, 
  Upload, Search, Filter, Calendar, 
  Phone, Star, Plus, Heart, DollarSign, 
  Users, Baby, Sparkles, CheckCircle2, AlertCircle, X, Pencil, Save, Footprints, TrendingUp, Layers,
  Home, ChevronDown, Droplets, Trash2, LineChart as LucideLineChart, Landmark, Download, GraduationCap, PenTool, UserPlus,
  ArrowUpRight, ArrowDownRight, MessageSquareText, Coins, Megaphone, Camera, User, Clock, Briefcase, BellRing
} from 'lucide-react';
import { Cell as CellTypeData, Report, Share, Baptism, CellType, Visitor } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart as RePieChart, Pie, Cell as ReCell, Legend, LineChart, Line
} from 'recharts';

interface AdminDashboardProps {
  cells: CellTypeData[];
  reports: Report[];
  shares: Share[];
  baptisms: Baptism[];
  activeTab: string;
  onAddShare: (share: Omit<Share, 'id'>) => void;
  onDeleteShare: (id: string) => void;
  onAddBaptism: (baptism: Omit<Baptism, 'id'>) => void;
  onDeleteReport: (id: string) => void;
  onUpdateCell: (cell: CellTypeData) => void;
  onAddCell: (cell: Omit<CellTypeData, 'id'>) => void;
  onDeleteCell: (id: string) => void;
  onNotify: (title: string, message: string, type: 'visitor' | 'late' | 'event' | 'info' | 'notice', phone?: string, cellId?: string) => void;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  cells, reports, shares, baptisms, activeTab, onAddShare, onDeleteShare, onAddBaptism, onDeleteReport, onUpdateCell, onAddCell, onDeleteCell, onNotify
}) => {
  const [filterCell, setFilterCell] = useState('Todas');
  const [filterType, setFilterType] = useState<CellType | 'Todas'>('Todas');
  
  const [reportFilterDate, setReportFilterDate] = useState<string>('');
  const [reportFilterPeriod, setReportFilterPeriod] = useState<string>('all');
  const [reportFilterYear, setReportFilterYear] = useState<string>(new Date().getFullYear().toString());

  const [baptismForm, setBaptismForm] = useState({ name: '', whatsapp: '', date: '', cellName: '' });
  const [shareForm, setShareForm] = useState({ title: '', description: '', fileUrl: '' });
  
  const [noticeForm, setNoticeForm] = useState({ recipientId: 'all', title: '', message: '' });

  const [showCellForm, setShowCellForm] = useState(false);
  const [editingCellId, setEditingCellId] = useState<string | null>(null);
  const [cellFormData, setCellFormData] = useState<Omit<CellTypeData, 'id'>>({
    name: '', leader: '', host: '', trainee: '', secretary: '', team: [],
    address: '', type: 'Adulto', day: 'Quinta-Feira', time: '20:00 - 21:00',
    region: 'Dom Bosco', phone: '', leaderPhoto: ''
  });

  const [dismissedPendingIds, setDismissedPendingIds] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const getDayOfWeek = (dateString: string) => {
    const days = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const d = new Date(dateString + 'T12:00:00'); 
    return days[d.getDay()];
  };

  const filteredReportsForList = useMemo(() => {
    const now = new Date();
    now.setHours(0,0,0,0);

    return reports.filter(r => {
      const cell = cells.find(c => c.id === r.cellId);
      const matchType = filterType === 'Todas' || (cell && cell.type === filterType);
      const matchCellName = filterCell === 'Todas' || r.cellName === filterCell;

      if (!matchType || !matchCellName) return false;
      if (reportFilterDate) return r.date === reportFilterDate;
      
      const reportDate = new Date(r.date + 'T12:00:00');
      const reportYear = reportDate.getFullYear();
      
      let periodMatch = true;
      if (reportFilterPeriod !== 'all') {
        const diffTime = Math.abs(now.getTime() - reportDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        switch (reportFilterPeriod) {
          case 'week': periodMatch = diffDays <= 7; break;
          case 'month': periodMatch = reportDate.getMonth() === now.getMonth() && reportYear === now.getFullYear(); break;
          case 'quarter': {
            const currentQuarter = Math.floor(now.getMonth() / 3);
            const reportQuarter = Math.floor(reportDate.getMonth() / 3);
            periodMatch = currentQuarter === reportQuarter && reportYear === now.getFullYear();
            break;
          }
          case 'semester': {
            const currentSemester = now.getMonth() < 6 ? 0 : 1;
            const reportSemester = reportDate.getMonth() < 6 ? 0 : 1;
            periodMatch = currentSemester === reportSemester && reportYear === now.getFullYear();
            break;
          }
          case 'year': periodMatch = reportYear === now.getFullYear(); break;
          default:
            if (!isNaN(parseInt(reportFilterPeriod))) {
              periodMatch = (reportDate.getMonth() + 1).toString() === reportFilterPeriod && reportYear.toString() === reportFilterYear;
            }
        }
      }

      const yearMatch = reportFilterYear === 'all' || reportYear.toString() === reportFilterYear;
      return periodMatch && yearMatch;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [reports, reportFilterPeriod, reportFilterYear, reportFilterDate, filterType, filterCell, cells]);

  const availableReportYears = useMemo(() => {
    const yearsFromReports = reports.map(r => new Date(r.date + 'T12:00:00').getFullYear().toString());
    const staticYears = Array.from({ length: 2031 - 2024 + 1 }, (_, i) => (2024 + i).toString());
    return Array.from(new Set([...yearsFromReports, ...staticYears])).sort((a, b) => b.localeCompare(a));
  }, [reports]);

  const pendingReports = useMemo(() => {
    const now = new Date();
    const currentWeekStart = new Date(now);
    currentWeekStart.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    currentWeekStart.setHours(0, 0, 0, 0);

    return cells.filter(cell => {
      if (dismissedPendingIds.includes(cell.id)) return false;
      const matchType = filterType === 'Todas' || cell.type === filterType;
      const matchCell = filterCell === 'Todas' || cell.name === filterCell;
      if (!matchType || !matchCell) return false;

      const sentThisWeek = reports.some(r => {
        const reportDate = new Date(r.date + 'T12:00:00');
        return r.cellId === cell.id && reportDate >= currentWeekStart;
      });

      return !sentThisWeek;
    });
  }, [cells, reports, filterType, filterCell, dismissedPendingIds]);

  const metricsData = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const filteredReports = reports.filter(r => {
      const cell = cells.find(c => c.id === r.cellId);
      if (!cell) return false;
      const matchType = filterType === 'Todas' || cell.type === filterType;
      const matchCell = filterCell === 'Todas' || r.cellName === filterCell;
      const reportDate = new Date(r.date + 'T12:00:00');
      const reportYear = reportDate.getFullYear().toString();
      const matchYear = reportFilterYear === 'all' || reportYear === reportFilterYear;
      return matchType && matchCell && matchYear;
    });

    const totalAdults = filteredReports.reduce((sum, r) => sum + r.attendance, 0);
    const totalChildren = filteredReports.reduce((sum, r) => sum + (r.childrenCount || 0), 0);
    const totalConversions = filteredReports.reduce((sum, r) => sum + (r.conversions || 0), 0);
    const totalOffering = filteredReports.reduce((sum, r) => sum + r.offering + (r.kidsOffering || 0), 0);
    const totalVisitors = filteredReports.reduce((sum, r) => sum + r.visitors, 0);
    const totalFirstTimeVisitors = filteredReports.reduce((sum, r) => sum + (r.firstTimeVisitorsCount || 0), 0);
    const totalOfferingAdult = filteredReports.reduce((sum, r) => sum + r.offering, 0);
    const totalOfferingKids = filteredReports.reduce((sum, r) => sum + (r.kidsOffering || 0), 0);
    const totalBaptisms = baptisms.filter(b => filterCell === 'Todas' || b.cellName === filterCell).length;

    const thisMonthReports = filteredReports.filter(r => {
      const d = new Date(r.date + 'T12:00:00');
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    const lastMonthReports = filteredReports.filter(r => {
      const d = new Date(r.date + 'T12:00:00');
      const targetMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const targetYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      return d.getMonth() === targetMonth && d.getFullYear() === targetYear;
    });

    const calcGrowth = (curr: number, prev: number) => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return Math.round(((curr - prev) / prev) * 100);
    };

    const growthAttendance = calcGrowth(
      thisMonthReports.reduce((s, r) => s + r.attendance, 0),
      lastMonthReports.reduce((s, r) => s + r.attendance, 0)
    );

    let healthStatus: 'Boa' | 'Ruim' | 'Precisa de Atenção' = 'Precisa de Atenção';
    if (growthAttendance > 0 && (totalConversions > 0 || totalVisitors > 5)) healthStatus = 'Boa';
    else if (growthAttendance < -10 || (totalVisitors === 0 && totalConversions === 0 && growthAttendance < 0)) healthStatus = 'Ruim';

    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const monthlyProgression = monthNames.map((month, idx) => {
      const monthReports = filteredReports.filter(r => new Date(r.date + 'T12:00:00').getMonth() === idx);
      return {
        name: month,
        presenca: monthReports.reduce((s, r) => s + r.attendance, 0),
        ofertas: monthReports.reduce((s, r) => s + r.offering + (r.kidsOffering || 0), 0)
      };
    });

    const attendanceByCell = filteredReports.reduce((acc: any, r) => { acc[r.cellName] = (acc[r.cellName] || 0) + r.attendance; return acc; }, {});
    const chartData = Object.keys(attendanceByCell).map(name => ({ name, presenca: attendanceByCell[name] }));
    
    const typeDistribution = filteredReports.reduce((acc: any, r) => { 
      const cell = cells.find(c => c.id === r.cellId); 
      if (cell) acc[cell.type] = (acc[cell.type] || 0) + 1; 
      return acc; 
    }, {});
    const pieData = Object.keys(typeDistribution).map(name => ({ name, value: typeDistribution[name] }));

    const recentComments = filteredReports
      .filter(r => r.summary && r.summary.trim() !== '')
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 6);
    
    return { 
      chartData, pieData, totalAdults, totalChildren, totalConversions, totalOffering, 
      totalVisitors, totalFirstTimeVisitors, totalOfferingAdult, totalOfferingKids, totalBaptisms,
      monthlyProgression, growthAttendance, recentComments, healthStatus
    };
  }, [reports, cells, filterCell, filterType, reportFilterYear, baptisms]);

  const COLORS = ['#00b4bc', '#000000', '#050426', '#10b981'];

  const handleOpenCellForm = (cell?: CellTypeData) => {
    if (cell) {
      setEditingCellId(cell.id);
      setCellFormData({ ...cell });
    } else {
      setEditingCellId(null);
      setCellFormData({
        name: '', leader: '', host: '', trainee: '', secretary: '', team: [],
        address: '', type: 'Adulto', day: 'Quinta-Feira', time: '20:00 - 21:00',
        region: 'Dom Bosco', phone: '', leaderPhoto: ''
      });
    }
    setShowCellForm(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCellFormData({ ...cellFormData, leaderPhoto: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCellFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCellId) onUpdateCell({ ...cellFormData, id: editingCellId });
    else onAddCell(cellFormData);
    setShowCellForm(false);
  };

  const updateTeamMember = (index: number, name: string) => {
    const newTeam = [...cellFormData.team];
    if (name === '') newTeam.splice(index, 1);
    else newTeam[index] = name;
    setCellFormData({ ...cellFormData, team: newTeam });
  };

  const addTeamMember = () => {
    if (cellFormData.team.length < 10) setCellFormData({ ...cellFormData, team: [...cellFormData.team, ''] });
  };

  const handleSendAppNotice = () => {
    if (!noticeForm.title || !noticeForm.message) return alert("Preencha título e mensagem.");
    
    if (noticeForm.recipientId === 'all') {
      cells.forEach(c => onNotify(noticeForm.title, noticeForm.message, 'notice', undefined, c.id));
      alert("Aviso enviado para todos os líderes!");
    } else {
      onNotify(noticeForm.title, noticeForm.message, 'notice', undefined, noticeForm.recipientId);
      alert("Aviso enviado para o líder selecionado!");
    }
    setNoticeForm({ ...noticeForm, title: '', message: '' });
  };

  const handleSendWhatsAppNotice = () => {
    if (noticeForm.recipientId === 'all') return alert("Selecione um líder específico para enviar via WhatsApp.");
    const cell = cells.find(c => c.id === noticeForm.recipientId);
    if (!cell || !cell.phone) return alert("Telefone não cadastrado.");
    
    const message = `*Aviso Importante - Viver em Cristo*\n\n*${noticeForm.title}*\n\n${noticeForm.message}`;
    window.open(`https://wa.me/55${cell.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const sendWhatsAppToVisitor = (visitor: Visitor, cellName: string) => {
    const cleanPhone = visitor.phone.replace(/\D/g, '');
    const message = `Olá ${visitor.name}! Recebemos o registro da sua visita na Célula ${cellName}. Que alegria ter você conosco!`;
    window.open(`https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleCobrarRelatorio = (cell: CellTypeData) => {
    const cleanPhone = cell.phone.replace(/\D/g, '');
    if (!cleanPhone) return alert("Telefone do líder não cadastrado!");
    const message = `Olá ${cell.leader}! Notamos que o relatório da Célula ${cell.name} referente a esta semana ainda não foi enviado no sistema. Poderia nos enviar assim que possível? Deus abençoe!`;
    window.open(`https://wa.me/55${cleanPhone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleDismissPending = (id: string) => {
    if (confirm("Deseja remover esta pendência da lista desta semana?")) {
      setDismissedPendingIds(prev => [...prev, id]);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      
      {activeTab === 'admin-relatorios' && (
        <div className="space-y-10 max-w-5xl mx-auto">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 px-2">
            <div>
              <h3 className="text-4xl font-black text-primary uppercase tracking-tighter leading-none">Relatórios Cadastrados</h3>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-2">Visão geral dos encontros enviados</p>
            </div>

            <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-[2rem] shadow-xl shadow-black/5 border border-gray-100">
               <div className="flex items-center gap-2 px-3 border-r border-gray-100 h-10">
                 <Layers size={16} className="text-secondary" />
                 <select value={filterType} onChange={e => { setFilterType(e.target.value as any); setFilterCell('Todas'); }} className="bg-transparent text-[10px] font-black uppercase outline-none appearance-none pr-5 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:10px] bg-right bg-no-repeat">
                   <option value="Todas">Tipos (Todos)</option>
                   <option value="Adulto">Adulto</option>
                   <option value="Jovem">Jovem</option>
                   <option value="Juvenil">Juvenil</option>
                 </select>
               </div>
               <div className="flex items-center gap-2 px-3 border-r border-gray-100 h-10">
                 <MapPin size={16} className="text-secondary" />
                 <select value={filterCell} onChange={e => setFilterCell(e.target.value)} className="bg-transparent text-[10px] font-black uppercase outline-none appearance-none pr-5 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:10px] bg-right bg-no-repeat">
                   <option value="Todas">Células (Todas)</option>
                   {cells.filter(c => filterType === 'Todas' || c.type === filterType).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                 </select>
               </div>
               <div className="flex items-center gap-3 px-4 border-r border-gray-100 h-10">
                 <Calendar size={18} className="text-secondary" />
                 <input type="date" value={reportFilterDate} onChange={(e) => setReportFilterDate(e.target.value)} className="bg-transparent text-[11px] font-black uppercase tracking-wider outline-none cursor-pointer" />
                 {reportFilterDate && <button onClick={() => setReportFilterDate('')} className="p-1.5 text-red-500 hover:bg-red-50 rounded-full"><X size={14} /></button>}
               </div>
               {!reportFilterDate && (
                 <>
                  <div className="flex items-center gap-1 px-2 border-r border-gray-100">
                    <select value={reportFilterPeriod} onChange={(e) => setReportFilterPeriod(e.target.value)} className="bg-transparent text-[11px] font-black uppercase outline-none p-2 appearance-none pr-6 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:10px] bg-right bg-no-repeat">
                      <option value="all">Período (Todos)</option>
                      <option value="week">Esta Semana</option>
                      <option value="month">Este Mês</option>
                      <option value="quarter">Este Trimestre</option>
                      <option value="semester">Este Semestre</option>
                      <option value="year">Anual ({new Date().getFullYear()})</option>
                      <hr />
                      <option value="1">Janeiro</option><option value="2">Fevereiro</option><option value="3">Março</option><option value="4">Abril</option><option value="5">Maio</option><option value="6">Junho</option><option value="7">Julho</option><option value="8">Agosto</option><option value="9">Setembro</option><option value="10">Outubro</option><option value="11">Novembro</option><option value="12">Dezembro</option>
                    </select>
                  </div>
                  <div className="flex items-center gap-1 px-4">
                    <select value={reportFilterYear} onChange={(e) => setReportFilterYear(e.target.value)} className="bg-transparent text-[11px] font-black uppercase outline-none p-2 appearance-none pr-6 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:10px] bg-right bg-no-repeat">
                      <option value="all">Ano (Todos)</option>
                      {availableReportYears.map(y => <option key={y} value={y}>{y}</option>)}
                    </select>
                  </div>
                 </>
               )}
            </div>
          </div>

          {pendingReports.length > 0 && (
            <div className="bg-red-50/50 p-6 md:p-8 rounded-[2.5rem] border border-red-100 animate-in slide-in-from-top-4 duration-500">
              <div className="flex items-center gap-3 mb-6">
                <BellRing size={20} className="text-red-500 animate-pulse" />
                <h4 className="text-sm font-black text-red-600 uppercase tracking-widest">Relatórios Pendentes desta Semana</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingReports.map(cell => (
                  <div key={cell.id} className="bg-white p-5 rounded-2xl border border-red-100 shadow-sm flex flex-col justify-between group hover:shadow-md transition-all relative">
                    <button 
                      onClick={() => handleDismissPending(cell.id)}
                      className="absolute top-3 right-3 p-1.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
                      title="Remover da lista de pendentes"
                    >
                      <X size={14} />
                    </button>
                    <div>
                      <div className="flex justify-between items-start mb-2 pr-6">
                        <p className="font-black text-primary text-xs uppercase tracking-tight leading-none">{cell.name}</p>
                        <span className="text-[8px] font-black px-2 py-0.5 rounded bg-red-500 text-white uppercase tracking-widest">Atrasado</span>
                      </div>
                      <p className="text-[10px] text-gray-500 font-bold mb-4">Líder: {cell.leader}</p>
                    </div>
                    <button 
                      onClick={() => handleCobrarRelatorio(cell)}
                      className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white py-3 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-green-500/20"
                    >
                      <MessageCircle size={14} /> Cobrar no WhatsApp
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-6">
            {filteredReportsForList.length === 0 && pendingReports.length === 0 ? (
              <div className="bg-white p-24 rounded-[3.5rem] text-center border-2 border-dashed border-gray-200">
                <Search size={64} className="mx-auto mb-4 opacity-5 text-secondary" />
                <p className="font-black text-gray-400 uppercase tracking-widest text-[10px]">Nenhum relatório encontrado</p>
              </div>
            ) : (
              filteredReportsForList.map(report => (
                <div key={report.id} className="bg-white rounded-[2rem] shadow-sm border border-gray-50 overflow-hidden group hover:shadow-xl transition-all">
                  <div className="bg-gray-50/50 px-6 py-4 flex items-center justify-between border-b border-gray-100">
                    <div className="flex items-center gap-4">
                      <div className="bg-primary text-white w-12 h-12 rounded-[1.25rem] flex flex-col items-center justify-center shadow-lg">
                        <span className="text-[8px] font-black uppercase leading-none opacity-60">{new Date(report.date + 'T12:00:00').toLocaleDateString('pt-BR', {month: 'short'})}</span>
                        <span className="text-xl font-black leading-none">{new Date(report.date + 'T12:00:00').getDate()}</span>
                      </div>
                      <div>
                        <p className="font-black text-primary text-xs uppercase leading-tight tracking-wider">{report.cellName}</p>
                        <p className="text-[9px] text-secondary font-black uppercase mt-0.5">{getDayOfWeek(report.date)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={() => onDeleteReport(report.id)} className="p-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                    </div>
                  </div>
                  <div className="p-6 space-y-6">
                    <p className="text-sm text-gray-600 font-bold italic border-l-4 border-secondary/20 pl-4 break-words whitespace-pre-wrap overflow-hidden">"{report.summary || 'Relatório sem resumo.'}"</p>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 group/item hover:bg-white transition-all"><p className="text-[8px] font-black text-gray-400 uppercase mb-1">Adultos</p><div className="flex items-center gap-2"><Users size={14} className="text-primary"/><span className="text-sm font-black text-primary">{report.attendance}</span></div></div>
                      <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 group/item hover:bg-white transition-all"><p className="text-[8px] font-black text-gray-400 uppercase mb-1">Visit. Totais</p><div className="flex items-center gap-2"><Star size={14} className="text-secondary"/><span className="text-sm font-black text-primary">{report.visitors}</span></div></div>
                      <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 group/item hover:bg-white transition-all"><p className="text-[8px] font-black text-gray-400 uppercase mb-1">Visit. 1ª Vez</p><div className="flex items-center gap-2"><Star size={14} className="text-amber-500"/><span className="text-sm font-black text-primary">{report.firstTimeVisitorsCount || 0}</span></div></div>
                      <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 group/item hover:bg-white transition-all"><p className="text-[8px] font-black text-gray-400 uppercase mb-1">Conversões</p><div className="flex items-center gap-2"><Heart size={14} className="text-red-500"/><span className="text-sm font-black text-primary">{report.conversions}</span></div></div>
                      <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100 group/item hover:bg-white transition-all"><p className="text-[8px] font-black text-gray-400 uppercase mb-1">Visitas</p><div className="flex items-center gap-2"><Footprints size={14} className="text-primary opacity-40"/><span className="text-sm font-black text-primary">{report.weeklyVisits || 0}</span></div></div>
                      <div className="p-3 bg-blue-50/50 rounded-2xl border border-blue-100 group/item hover:bg-white transition-all"><p className="text-[8px] font-black text-blue-400 uppercase mb-1">Crianças</p><div className="flex items-center gap-2"><Baby size={14} className="text-blue-500"/><span className="text-sm font-black text-blue-600">{report.childrenCount || 0}</span></div></div>
                      <div className="p-3 bg-green-50/50 rounded-2xl border border-green-100 group/item hover:bg-white transition-all"><p className="text-[8px] font-black text-green-500 uppercase mb-1">Oferta Adulto</p><div className="flex items-center gap-2"><Landmark size={14} className="text-green-600"/><span className="text-sm font-black text-green-700">R${report.offering.toFixed(2)}</span></div></div>
                      <div className="p-3 bg-green-50/50 rounded-2xl border border-green-100 group/item hover:bg-white transition-all"><p className="text-[8px] font-black text-green-500 uppercase mb-1">Oferta Kids</p><div className="flex items-center gap-2"><DollarSign size={14} className="text-green-600"/><span className="text-sm font-black text-green-700">R${(report.kidsOffering || 0).toFixed(2)}</span></div></div>
                      <div className="p-3 bg-primary text-white rounded-2xl shadow-lg shadow-black/10 flex flex-col justify-center col-span-2 md:col-span-2 group/item hover:scale-[1.02] transition-all"><p className="text-[7px] font-black uppercase opacity-60 mb-1">Oferta Total</p><p className="text-base font-black">R${(report.offering + (report.kidsOffering || 0)).toFixed(2)}</p></div>
                    </div>

                    {report.firstTimeVisitorsList && report.firstTimeVisitorsList.length > 0 && (
                      <div className="pt-4 border-t border-gray-100">
                        <p className="text-[10px] font-black text-primary uppercase tracking-widest mb-4 flex items-center gap-2">
                          <Sparkles size={14} className="text-secondary" /> Visitantes de 1ª Vez Cadastrados
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {report.firstTimeVisitorsList.map((visitor, vIdx) => (
                            <div key={vIdx} className="bg-gray-50/80 p-4 rounded-2xl border border-gray-100 flex flex-col gap-2 hover:bg-white hover:shadow-md transition-all">
                              <div className="flex justify-between items-start">
                                <p className="font-black text-primary text-sm uppercase leading-none">{visitor.name}</p>
                                <span className={`text-[8px] font-black px-2 py-0.5 rounded shadow-sm border ${visitor.isBaptized ? 'bg-green-500 text-white border-green-600' : 'bg-red-500 text-white border-red-600'}`}>
                                  {visitor.isBaptized ? 'BATIZADO' : 'NÃO BATIZADO'}
                                </span>
                              </div>
                              <div className="space-y-1.5 mt-1">
                                <div className="flex items-center gap-2 text-gray-500">
                                  <MapPin size={12} className="shrink-0" />
                                  <p className="text-[10px] font-medium leading-tight">{visitor.address}</p>
                                </div>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2 text-gray-500">
                                    <Phone size={12} className="shrink-0" />
                                    <p className="text-[10px] font-bold">{visitor.phone}</p>
                                  </div>
                                  <button 
                                    onClick={() => sendWhatsAppToVisitor(visitor, report.cellName)}
                                    className="p-1.5 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors shadow-sm"
                                    title="Enviar Boas-vindas"
                                  >
                                    <MessageCircle size={14} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'admin-metricas' && (
        <div className="space-y-12 max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 px-2">
            <div><h3 className="text-4xl font-black text-primary uppercase tracking-tighter leading-none">Painel de Métricas</h3><p className="text-gray-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-2">Inteligência de dados estratégica</p></div>
            <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-[2rem] shadow-xl shadow-black/5 border border-gray-100">
               <div className="flex items-center gap-3 px-4 border-r border-gray-100 h-10">
                 <Layers size={16} className="text-secondary" />
                 <select value={filterType} onChange={e => { setFilterType(e.target.value as any); setFilterCell('Todas'); }} className="bg-transparent text-[11px] font-black uppercase outline-none appearance-none pr-6 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:10px] bg-right bg-no-repeat">
                   <option value="Todas">Todos Tipos</option>
                   <option value="Adulto">Adulto</option>
                   <option value="Jovem">Jovem</option>
                   <option value="Juvenil">Juvenil</option>
                 </select>
               </div>
               <div className="flex items-center gap-3 px-4 border-r border-gray-100 h-10">
                 <Search size={16} className="text-secondary" />
                 <select value={filterCell} onChange={e => setFilterCell(e.target.value)} className="bg-transparent text-[11px] font-black uppercase outline-none appearance-none pr-6 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:10px] bg-right bg-no-repeat">
                   <option value="Todas">Todas Células</option>
                   {cells.filter(c => filterType === 'Todas' || c.type === filterType).map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                 </select>
               </div>
               <div className="flex items-center gap-3 px-4 h-10">
                 <Calendar size={16} className="text-secondary" />
                 <select value={reportFilterYear} onChange={e => setReportFilterYear(e.target.value)} className="bg-transparent text-[11px] font-black uppercase outline-none appearance-none pr-6 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:10px] bg-right bg-no-repeat">
                   {availableReportYears.map(y => <option key={y} value={y}>{y}</option>)}
                 </select>
               </div>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
             <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:scale-[1.03] transition-all group relative overflow-hidden">
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Presentes</p>
               <div className="flex items-center gap-3"><Users className="text-secondary opacity-40" size={24}/><p className="text-3xl font-black text-primary">{metricsData.totalAdults}</p></div>
               <div className={`absolute top-2 right-4 flex items-center gap-1 text-[8px] font-black px-1.5 py-0.5 rounded-full ${metricsData.growthAttendance >= 0 ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                 {metricsData.growthAttendance >= 0 ? <ArrowUpRight size={8}/> : <ArrowDownRight size={8}/>}
                 {Math.abs(metricsData.growthAttendance)}%
               </div>
             </div>
             
             <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:scale-[1.03] transition-all group overflow-hidden">
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Visitantes</p>
               <div className="flex items-center gap-3"><Star className="text-amber-400 opacity-40" size={24}/><p className="text-3xl font-black text-primary">{metricsData.totalVisitors}</p></div>
             </div>

             <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:scale-[1.03] transition-all group overflow-hidden">
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Conversões</p>
               <div className="flex items-center gap-3"><Heart className="text-red-500 opacity-40" size={24}/><p className="text-3xl font-black text-primary">{metricsData.totalConversions}</p></div>
             </div>

             <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:scale-[1.03] transition-all group overflow-hidden">
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Visit. 1 Vez</p>
               <div className="flex items-center gap-3"><Sparkles className="text-secondary opacity-40" size={24}/><p className="text-3xl font-black text-primary">{metricsData.totalFirstTimeVisitors}</p></div>
             </div>
             
             <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:scale-[1.03] transition-all group overflow-hidden">
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Crianças</p>
               <div className="flex items-center gap-3"><Baby className="text-blue-400 opacity-40" size={24}/><p className="text-3xl font-black text-primary">{metricsData.totalChildren}</p></div>
             </div>

             <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:scale-[1.03] transition-all group overflow-hidden">
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Oferta Adulto</p>
               <div className="flex items-center gap-3"><Landmark className="text-green-500 opacity-40" size={24}/><p className="text-xl font-black text-primary">R${metricsData.totalOfferingAdult.toFixed(0)}</p></div>
             </div>

             <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm hover:scale-[1.03] transition-all group overflow-hidden">
               <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Oferta Kids</p>
               <div className="flex items-center gap-3"><DollarSign className="text-green-600 opacity-40" size={24}/><p className="text-xl font-black text-primary">R${metricsData.totalOfferingKids.toFixed(0)}</p></div>
             </div>
             
             <div className="bg-primary p-6 rounded-[2.5rem] shadow-xl flex flex-col justify-center overflow-hidden">
               <p className="text-[8px] font-black text-secondary uppercase tracking-widest mb-1 opacity-80">Arrecadação Total</p>
               <p className="text-xl font-black text-white">R${metricsData.totalOffering.toFixed(0)}</p>
             </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-12 rounded-[4rem] border border-gray-100 shadow-xl shadow-black/5">
              <h4 className="text-2xl font-black text-primary uppercase tracking-tighter mb-10 flex items-center gap-3"><TrendingUp className="text-secondary" /> Evolução Temporal (Progressões)</h4>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metricsData.monthlyProgression}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#9ca3af'}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 800, fill: '#9ca3af'}} />
                    <Tooltip contentStyle={{borderRadius: '2rem', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)'}} />
                    <Line type="monotone" dataKey="presenca" stroke="#00b4bc" strokeWidth={4} dot={{ r: 6, fill: '#00b4bc', strokeWidth: 2, stroke: '#fff' }} activeDot={{ r: 8 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-12 rounded-[4rem] border border-gray-100 shadow-xl shadow-black/5 flex flex-col items-center">
              <h4 className="text-2xl font-black text-primary uppercase tracking-tighter mb-10 flex items-center gap-3"><Layers className="text-secondary" /> Mix de Tipos de Célula</h4>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie data={metricsData.pieData} innerRadius={80} outerRadius={110} paddingAngle={8} dataKey="value">
                      {metricsData.pieData.map((entry, index) => <ReCell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{borderRadius: '1.5rem', border: 'none'}} />
                    <Legend iconType="circle" wrapperStyle={{fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase'}} />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 bg-white p-12 rounded-[4rem] border border-gray-100 shadow-xl shadow-black/5">
              <h4 className="text-2xl font-black text-primary uppercase tracking-tighter mb-10 flex items-center gap-3"><MessageSquareText className="text-secondary" /> Comentários e Testemunhos Recentes</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {metricsData.recentComments.length === 0 ? (
                  <p className="col-span-full text-center py-10 text-gray-400 font-bold uppercase text-[10px]">Nenhum comentário registrado nos últimos relatórios.</p>
                ) : (
                  metricsData.recentComments.map((comment, idx) => (
                    <div key={idx} className="p-6 bg-gray-50 rounded-3xl border border-gray-100 hover:bg-white hover:shadow-lg transition-all group">
                      <div className="flex justify-between items-start mb-3">
                        <p className="text-[9px] font-black text-secondary uppercase tracking-widest">{comment.cellName}</p>
                        <p className="text-[8px] font-bold text-gray-400">{new Date(comment.date + 'T12:00:00').toLocaleDateString()}</p>
                      </div>
                      <p className="text-xs text-gray-600 italic font-medium leading-relaxed break-words whitespace-pre-wrap overflow-hidden">"{comment.summary}"</p>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div className="bg-primary p-12 rounded-[4rem] text-white shadow-2xl shadow-black/40">
              <div className="flex justify-between items-start mb-8">
                <h4 className="text-xl font-black uppercase tracking-tighter text-secondary">Saúde da Rede</h4>
                <div className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                  metricsData.healthStatus === 'Boa' ? 'bg-green-500/20 text-green-400 border-green-500/30' : 
                  metricsData.healthStatus === 'Ruim' ? 'bg-red-500/20 text-red-400 border-red-500/30' : 
                  'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
                }`}>
                  {metricsData.healthStatus}
                </div>
              </div>
              
              <div className="space-y-8">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Média de Presença</p>
                  <p className="text-2xl font-black">{Math.round(metricsData.totalAdults / (reports.length || 1))}</p>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Visitantes</p>
                  <p className="text-2xl font-black text-amber-400">{metricsData.totalVisitors}</p>
                </div>
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">Conversões</p>
                  <p className="text-2xl font-black text-secondary">+{metricsData.totalConversions}</p>
                </div>
                <div className="flex items-center justify-between opacity-50">
                  <p className="text-[9px] font-bold uppercase tracking-widest">Batismos</p>
                  <p className="text-xl font-black text-blue-400">{metricsData.totalBaptisms}</p>
                </div>
                <div className="pt-4">
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div className={`h-full transition-all duration-1000 ${
                      metricsData.healthStatus === 'Boa' ? 'bg-green-500' : 
                      metricsData.healthStatus === 'Ruim' ? 'bg-red-500' : 
                      'bg-yellow-500'
                    }`} style={{width: `${Math.min(Math.max(metricsData.growthAttendance + 50, 10), 100)}%`}}></div>
                  </div>
                  <p className="text-[8px] font-black uppercase tracking-widest mt-2 opacity-40 text-center">Diagnóstico Baseado em Crescimento e Vidas</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'admin-avisos' && (
        <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="bg-white p-12 rounded-[4rem] shadow-xl shadow-black/5 border border-gray-100">
            <h3 className="text-4xl font-black text-primary uppercase tracking-tighter mb-10 flex items-center gap-4 leading-none"><Megaphone className="text-secondary" /> Central de Avisos</h3>
            <div className="space-y-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Destinatário</label>
                <select 
                  value={noticeForm.recipientId} 
                  onChange={e => setNoticeForm({ ...noticeForm, recipientId: e.target.value })} 
                  className="w-full p-5 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-lg focus:border-secondary appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:14px] bg-[right_20px_center] bg-no-repeat pr-12"
                >
                  <option value="all">Todos os Líderes</option>
                  {cells.map(c => <option key={c.id} value={c.id}>{c.name} ({c.leader})</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Título do Aviso</label>
                <input 
                  placeholder="Ex: Reunião Geral de Líderes" 
                  value={noticeForm.title} 
                  onChange={e => setNoticeForm({ ...noticeForm, title: e.target.value })} 
                  className="w-full p-5 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-lg focus:border-secondary transition-all" 
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Mensagem</label>
                <textarea 
                  rows={6} 
                  placeholder="Escreva aqui o comunicado..." 
                  value={noticeForm.message} 
                  onChange={e => setNoticeForm({ ...noticeForm, message: e.target.value })} 
                  className="w-full p-6 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-medium text-gray-700 focus:border-secondary transition-all resize-none break-words whitespace-pre-wrap overflow-hidden" 
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                <button onClick={handleSendAppNotice} className="bg-primary text-white py-6 rounded-2xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3">
                  <Megaphone size={20} /> Enviar no App
                </button>
                <button onClick={handleSendWhatsAppNotice} disabled={noticeForm.recipientId === 'all'} className={`py-6 rounded-2xl font-black uppercase tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3 ${noticeForm.recipientId === 'all' ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-green-500 text-white'}`}>
                  <MessageCircle size={20} /> Enviar WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'admin-batismo' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <div className="bg-white p-10 rounded-[3rem] shadow-xl shadow-black/5 border border-gray-100 h-fit">
            <h3 className="text-3xl font-black mb-8 text-primary flex items-center gap-3 uppercase tracking-tighter leading-none"><Plus className="text-secondary" /> Novo Batizando</h3>
            <div className="space-y-5">
              <div className="space-y-1.5"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Nome Completo</label><input placeholder="Ex: Maria Oliveira" value={baptismForm.name} onChange={e => setBaptismForm({...baptismForm, name: e.target.value})} className="w-full p-5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-secondary font-bold text-lg" /></div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Telefone / WhatsApp</label><input placeholder="31 90000-0000" value={baptismForm.whatsapp} onChange={e => setBaptismForm({...baptismForm, whatsapp: e.target.value})} className="w-full p-5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-secondary font-bold text-lg" /></div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Célula</label>
                <select value={baptismForm.cellName} onChange={e => setBaptismForm({...baptismForm, cellName: e.target.value})} className="w-full p-5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-secondary font-bold text-lg appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20width%3D%2212%22%20height%3D%228%22%20viewBox%3D%220%200%2012%208%22%20fill%3D%22none%22%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%3E%3Cpath%20d%3D%22M1%201L6%206L11%201%22%20stroke%3D%22%2300b4bc%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22/%3E%3C/svg%3E')] bg-[length:12px] bg-[right_20px_center] bg-no-repeat pr-12">
                  <option value="">Selecione a célula...</option>
                  {cells.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Data do Batismo</label><input type="date" value={baptismForm.date} onChange={e => setBaptismForm({...baptismForm, date: e.target.value})} className="w-full p-5 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-secondary font-bold text-lg" /></div>
              <button onClick={() => { if(!baptismForm.cellName || !baptismForm.name) { alert('Preencha os campos obrigatórios!'); return; } onAddBaptism(baptismForm); setBaptismForm({name:'', whatsapp:'', date:'', cellName: ''}); }} className="w-full bg-primary text-white py-6 rounded-2xl font-black uppercase tracking-widest shadow-2xl shadow-black/10 active:scale-95 transition-all text-xl mt-4">Cadastrar para Batismo</button>
            </div>
          </div>
          <div className="lg:col-span-2 bg-white p-12 rounded-[3rem] shadow-xl shadow-black/5 border border-gray-100">
            <h3 className="text-3xl font-black mb-10 text-primary uppercase tracking-tighter leading-none">Candidatos ao Batismo</h3>
            <div className="space-y-5">
              {baptisms.length === 0 ? (
                <div className="text-center py-24 text-gray-300 font-bold uppercase text-[10px] tracking-widest border-2 border-dashed border-gray-50 rounded-[3rem]">Nenhum batizando cadastrado no momento</div>
              ) : (
                baptisms.map(b => (
                  <div key={b.id} className="p-8 bg-gray-50 rounded-[2.5rem] border border-gray-100 flex justify-between items-center group hover:bg-white hover:shadow-2xl hover:scale-[1.01] transition-all">
                    <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-white text-secondary rounded-2xl flex items-center justify-center shadow-md group-hover:bg-secondary group-hover:text-white transition-colors"><Droplets size={32}/></div>
                      <div>
                        <h5 className="font-black text-primary text-2xl leading-tight uppercase tracking-tighter">{b.name}</h5>
                        <div className="flex flex-wrap gap-4 mt-2">
                          <span className="text-[10px] font-black text-secondary uppercase tracking-widest flex items-center gap-2"><Calendar size={14}/> {new Date(b.date + 'T12:00:00').toLocaleDateString()}</span>
                          <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2"><Phone size={14}/> {b.whatsapp}</span>
                          <span className="text-[10px] font-black text-primary uppercase tracking-widest flex items-center gap-2 bg-gray-100 px-3 py-1 rounded-full"><Home size={12}/> {b.cellName}</span>
                        </div>
                      </div>
                    </div>
                    <button onClick={() => window.open(`https://wa.me/55${b.whatsapp.replace(/\D/g, '')}`)} className="p-5 bg-green-50 text-green-500 rounded-2xl hover:bg-green-500 hover:text-white transition-all shadow-xl shadow-green-500/10"><MessageCircle size={24}/></button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'admin-celulas' && (
        <div className="space-y-10 max-w-6xl mx-auto">
          {showCellForm ? (
            <div className="bg-white rounded-[3.5rem] p-10 border border-gray-100 shadow-xl animate-in fade-in slide-in-from-top-4 duration-500">
              <div className="flex items-center justify-between mb-10"><h3 className="text-3xl font-black text-primary uppercase tracking-tighter leading-none">{editingCellId ? 'Editar Célula' : 'Nova Célula'}</h3><button onClick={() => setShowCellForm(false)} className="p-3 hover:bg-gray-50 rounded-full text-gray-400"><X size={24}/></button></div>
              <form onSubmit={handleCellFormSubmit} className="space-y-8">
                <div className="flex flex-col items-center gap-4 py-4 bg-gray-50/50 rounded-3xl border border-dashed border-gray-200">
                  <div className="relative group">
                    <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-white shadow-xl bg-gray-200 flex items-center justify-center">
                      {cellFormData.leaderPhoto ? (
                        <img src={cellFormData.leaderPhoto} alt="Líder" className="w-full h-full object-cover" />
                      ) : (
                        <Camera size={40} className="text-gray-400" />
                      )}
                    </div>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="absolute bottom-0 right-0 p-3 bg-secondary text-primary rounded-full shadow-lg hover:bg-white transition-all active:scale-90">
                      <Plus size={20} />
                    </button>
                  </div>
                  <input type="file" hidden ref={fileInputRef} accept="image/*" onChange={handlePhotoUpload} />
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Foto do Líder</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Nome da Célula</label><input required value={cellFormData.name} onChange={e => setCellFormData({...cellFormData, name: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Líder</label><input required value={cellFormData.leader} onChange={e => setCellFormData({...cellFormData, leader: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Anfitrião</label><input required value={cellFormData.host} onChange={e => setCellFormData({...cellFormData, host: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Líder em Treinamento</label><input value={cellFormData.trainee} onChange={e => setCellFormData({...cellFormData, trainee: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Secretária(o)</label><input value={cellFormData.secretary} onChange={e => setCellFormData({...cellFormData, secretary: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Tipo</label><select value={cellFormData.type} onChange={e => setCellFormData({...cellFormData, type: e.target.value as any})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all"><option value="Adulto">Adulto</option><option value="Jovem">Jovem</option><option value="Juvenil">Juvenil</option></select></div>
                  <div className="col-span-1 md:col-span-2 lg:col-span-3 space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Endereço Completo</label><input required value={cellFormData.address} onChange={e => setCellFormData({...cellFormData, address: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Dia</label><select value={cellFormData.day} onChange={e => setCellFormData({...cellFormData, day: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all"><option value="Segunda-Feira">Segunda-Feira</option><option value="Terça-Feira">Terça-Feira</option><option value="Quarta-Feira">Quarta-Feira</option><option value="Quinta-Feira">Quinta-Feira</option><option value="Sexta-Feira">Sexta-Feira</option><option value="Sábado">Sábado</option><option value="Domingo">Domingo</option></select></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Horário</label><input value={cellFormData.time} onChange={e => setCellFormData({...cellFormData, time: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all" placeholder="Ex: 20:00 - 21:00" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Telefone/WhatsApp</label><input value={cellFormData.phone} onChange={e => setCellFormData({...cellFormData, phone: e.target.value})} className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-primary focus:border-secondary transition-all" placeholder="31 9..." /></div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Equipe de Trabalho (Até 10 pessoas)</label><button type="button" onClick={addTeamMember} disabled={cellFormData.team.length >= 10} className="text-secondary font-black text-[10px] uppercase flex items-center gap-2 hover:bg-secondary/10 px-3 py-1.5 rounded-full transition-all disabled:opacity-30"><UserPlus size={14}/> Adicionar Membro</button></div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                    {cellFormData.team.map((member, idx) => (<div key={idx} className="relative"><input value={member} onChange={e => updateTeamMember(idx, e.target.value)} placeholder={`Membro ${idx + 1}`} className="w-full p-3 bg-white border border-gray-100 rounded-xl outline-none font-bold text-xs focus:border-secondary transition-all" /><button type="button" onClick={() => updateTeamMember(idx, '')} className="absolute right-2 top-1/2 -translate-y-1/2 text-red-300 hover:text-red-500"><X size={12}/></button></div>))}
                  </div>
                </div>
                <div className="flex gap-4 pt-4"><button type="button" onClick={() => setShowCellForm(false)} className="flex-1 py-5 bg-gray-100 text-gray-500 rounded-2xl font-black uppercase tracking-widest hover:bg-gray-200 transition-all">Cancelar</button><button type="submit" className="flex-[2] py-5 bg-secondary text-primary rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-secondary/20 hover:scale-[1.02] transition-all">{editingCellId ? 'Salvar Alterações' : 'Criar Nova Célula'}</button></div>
              </form>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6 px-2">
                <div><h3 className="text-4xl font-black text-primary uppercase tracking-tighter leading-none">Nossas Células</h3><p className="text-gray-400 font-bold text-[10px] uppercase tracking-[0.2em] mt-2">Gestão do corpo de Cristo</p></div>
                <div className="flex items-center gap-4">
                  <div className="bg-white px-8 py-4 rounded-[1.5rem] border shadow-xl shadow-black/5 flex items-center gap-4 border-gray-100"><Users className="text-secondary" /> <span className="text-2xl font-black text-primary">{cells.length}</span></div>
                  <button onClick={() => handleOpenCellForm()} className="bg-primary text-white p-5 rounded-[1.5rem] shadow-xl hover:bg-black transition-all group flex items-center gap-3 active:scale-95"><Plus className="group-hover:rotate-90 transition-transform"/> <span className="font-black uppercase text-xs tracking-widest">Nova Célula</span></button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {cells.map(c => (
                  <div key={c.id} className="bg-white rounded-[3.5rem] p-8 md:p-10 border border-gray-100 shadow-sm hover:shadow-2xl transition-all group relative overflow-hidden flex flex-col h-full">
                    <div className="absolute top-8 right-8 flex gap-2 z-10">
                      <button onClick={() => handleOpenCellForm(c)} className="p-2.5 bg-gray-50 text-secondary rounded-xl hover:bg-secondary hover:text-white transition-all shadow-sm"><Pencil size={16}/></button>
                      <button onClick={() => { if(confirm(`Excluir a célula ${c.name}?`)) onDeleteCell(c.id); }} className="p-2.5 bg-gray-50 text-red-400 rounded-xl hover:bg-red-500 hover:text-white transition-all shadow-sm"><Trash2 size={16}/></button>
                    </div>
                    <div className="flex flex-col items-center text-center mb-8">
                      <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-white shadow-lg bg-gray-100 mb-4 group-hover:scale-105 transition-transform">
                        {c.leaderPhoto ? (
                          <img src={c.leaderPhoto} alt={c.leader} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300"><User size={40} /></div>
                        )}
                      </div>
                      <div className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase border tracking-widest mb-3 ${c.type === 'Adulto' ? 'bg-blue-50 text-blue-500 border-blue-100' : c.type === 'Jovem' ? 'bg-amber-50 text-amber-500 border-amber-100' : 'bg-rose-50 text-rose-500 border-rose-100'}`}>{c.type}</div>
                      <h4 className="text-2xl font-black text-primary uppercase leading-tight tracking-tighter">{c.name}</h4>
                      <p className="text-secondary font-black text-[10px] uppercase tracking-[0.2em] mt-1">Líder: {c.leader}</p>
                    </div>
                    <div className="space-y-4 pt-6 border-t border-gray-50 flex-1">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center gap-3"><div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400"><Home size={14}/></div><div><p className="text-xs font-black text-gray-400 uppercase">Anfitrião</p><p className="text-base font-bold text-primary">{c.host}</p></div></div>
                        <div className="flex items-center gap-3"><div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400"><GraduationCap size={14}/></div><div><p className="text-xs font-black text-gray-400 uppercase">Líder em Treinamento</p><p className="text-base font-bold text-primary">{c.trainee || 'N/A'}</p></div></div>
                        <div className="flex items-center gap-3"><div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400"><PenTool size={14}/></div><div><p className="text-xs font-black text-gray-400 uppercase">Secretária(o)</p><p className="text-base font-bold text-primary">{c.secretary || 'N/A'}</p></div></div>
                        <div className="flex items-center gap-3"><div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-gray-400"><Phone size={14}/></div><div><p className="text-xs font-black text-gray-400 uppercase">Telefone/WhatsApp</p><p className="text-base font-bold text-primary">{c.phone || 'N/A'}</p></div></div>
                      </div>
                      <div className="p-4 bg-gray-50/50 rounded-2xl border border-gray-100">
                        <div className="flex items-start gap-3"><MapPin size={16} className="text-secondary mt-0.5" /><div><p className="text-xs font-black text-gray-400 uppercase mb-1">Endereço Completo</p><p className="text-base font-bold text-gray-600 leading-relaxed break-words">{c.address}</p><div className="flex items-center gap-4 mt-2"><div className="flex items-center gap-1.5"><Calendar size={10} className="text-gray-400"/><span className="text-xs font-black uppercase text-gray-500">{c.day}</span></div><div className="flex items-center gap-1.5"><Clock size={10} className="text-gray-400"/><span className="text-xs font-black uppercase text-gray-500">{c.time}</span></div></div></div></div>
                      </div>
                      {c.team.length > 0 && (
                        <div className="pt-4"><p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-2"><Briefcase size={12}/> Equipe de Trabalho ({c.team.length})</p><div className="flex flex-wrap gap-1">{c.team.map((member, i) => (<span key={i} className="text-xs font-black text-secondary bg-secondary/5 border border-secondary/10 px-2 py-1 rounded-lg uppercase">{member}</span>))}</div></div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {activeTab === 'admin-compartilhamentos' && (
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="bg-white p-12 rounded-[4rem] shadow-xl shadow-black/5 border border-gray-100">
            <h3 className="text-3xl font-black mb-10 text-primary uppercase tracking-tighter flex items-center gap-4 leading-none"><Upload className="text-secondary" /> Enviar Material</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
              <div className="space-y-2"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Título do Estudo</label><input placeholder="Ex: A Parábola do Semeador" value={shareForm.title} onChange={e => setShareForm({...shareForm, title: e.target.value})} className="w-full p-5 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-lg focus:border-secondary transition-all" /></div>
              <div className="space-y-2"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Link do Arquivo</label><input placeholder="https://..." value={shareForm.fileUrl} onChange={e => setShareForm({...shareForm, fileUrl: e.target.value})} className="w-full p-5 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-bold text-lg focus:border-secondary transition-all" /></div>
            </div>
            <div className="space-y-2 mb-10"><label className="text-[10px] font-black uppercase text-gray-400 ml-1 tracking-widest">Orientação</label><textarea rows={3} placeholder="Instruções para os líderes..." value={shareForm.description} onChange={e => setShareForm({...shareForm, description: e.target.value})} className="w-full p-6 bg-gray-50 border border-gray-100 rounded-2xl outline-none font-medium text-gray-700 focus:border-secondary transition-all break-words whitespace-pre-wrap overflow-hidden" /></div>
            <button onClick={() => { if(!shareForm.title || !shareForm.fileUrl) return; onAddShare({...shareForm, date: new Date().toISOString()}); setShareForm({title:'', description:'', fileUrl:''}); }} className="w-full bg-secondary text-primary py-6 rounded-2xl font-black uppercase tracking-widest shadow-2xl shadow-secondary/10 active:scale-95 transition-all text-xl">Compartilhar Material</button>
          </div>
          <div className="space-y-6">
            <h4 className="text-xl font-black text-primary uppercase tracking-tighter px-4">Materiais Publicados</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shares.map(s => (
                <div key={s.id} className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-gray-100 flex items-start justify-between group hover:shadow-xl transition-all">
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-secondary uppercase tracking-widest leading-none">{new Date(s.date).toLocaleDateString()}</p>
                    <h5 className="text-xl font-black text-primary uppercase leading-tight tracking-tight">{s.title}</h5>
                    <p className="text-xs text-gray-400 font-medium italic line-clamp-2 break-words whitespace-pre-wrap overflow-hidden">"{s.description}"</p>
                    <div className="pt-2"><a href={s.fileUrl} target="_blank" className="text-secondary font-black text-[10px] uppercase tracking-widest flex items-center gap-2 hover:underline"><Download size={14}/> Ver Arquivo</a></div>
                  </div>
                  <button onClick={() => onDeleteShare(s.id)} className="p-2 text-gray-300 hover:text-red-500 transition-colors"><Trash2 size={18}/></button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
