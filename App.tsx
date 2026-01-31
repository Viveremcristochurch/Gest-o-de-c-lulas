
import React, { useState, useEffect } from 'react';
import Login from './pages/Login';
import Layout from './components/Layout';
import LeaderDashboard from './pages/LeaderDashboard';
import AdminDashboard from './pages/AdminDashboard';
import CellConfirmation from './pages/CellConfirmation';
import { UserRole, Cell, Report, Share, Baptism } from './types';
import { useCells } from './lib/hooks/useCells';
import { useReports } from './lib/hooks/useReports';
import { useShares } from './lib/hooks/useShares';
import { useBaptisms } from './lib/hooks/useBaptisms';
import { useNotifications } from './lib/hooks/useNotifications';
import { useAuth } from './lib/hooks/useAuth';

const App: React.FC = () => {
  // Use Supabase hooks
  const { session, login, confirmCell, logout, updateCell: updateAuthCell } = useAuth();
  const { cells, addCell, updateCell: updateCellInDb, deleteCell } = useCells();
  const { reports, addReport: addReportToDb, updateReport, deleteReport } = useReports(
    session.role === 'leader' ? session.cell?.id : undefined
  );
  const { shares, addShare, deleteShare } = useShares();
  const { baptisms, addBaptism } = useBaptisms();
  const { notifications, addNotification, markAsRead, deleteNotification } = useNotifications(
    session.role === 'leader' ? session.cell?.id : undefined
  );

  const [activeTab, setActiveTab] = useState('cadastrar');

  useEffect(() => {
    if (session.role === 'admin') {
      setActiveTab('admin-relatorios');
    } else if (session.role === 'leader') {
      setActiveTab('cadastrar');
    }
  }, [session.role]);

  // Notification helper (wrapper around hook)
  const addNotif = (title: string, message: string, type: 'visitor' | 'late' | 'event' | 'info' | 'notice', visitorPhone?: string, cellId?: string) => {
    addNotification(title, message, type, visitorPhone, cellId);
  };

  const handleLogin = (role: UserRole, cell: Cell | null, password?: string) => {
    login(role, cell, password);
  };

  const handleConfirmCell = () => {
    confirmCell();
  };

  const handleBackToLogin = () => {
    logout();
  };

  const handleLogout = () => {
    logout();
  };

  const handleUpdateCell = (updatedCell: Cell) => {
    updateCellInDb(updatedCell);
    updateAuthCell(updatedCell);
  };

  const handleAddCell = (newCell: Omit<Cell, 'id'>) => {
    addCell(newCell);
  };

  const handleDeleteCell = (id: string) => {
    deleteCell(id);
  };

  const handleAddReport = (newReport: Omit<Report, 'id'>) => {
    // Add report to database
    addReportToDb(newReport);

    // Create notifications
    if (newReport.isLate) {
      addNotif('Relatório Enviado', `O relatório da célula ${newReport.cellName} foi enviado fora do dia previsto.`, 'late', undefined, newReport.cellId);
    }

    if (newReport.firstTimeVisitorsCount > 0 && newReport.firstTimeVisitorsList && newReport.firstTimeVisitorsList.length > 0) {
      newReport.firstTimeVisitorsList.forEach(v => {
        if (v.name) {
          addNotif('Novo Visitante!', `${v.name} visitou a célula ${newReport.cellName}.`, 'visitor', v.phone, newReport.cellId);
        }
      });
    }

    if (newReport.conversions > 0) {
      addNotif('Vidas Salvas!', `A célula ${newReport.cellName} registrou ${newReport.conversions} novas conversões! Glória a Deus!`, 'info', undefined, newReport.cellId);
    }
  };

  const handleUpdateReport = (updatedReport: Report) => {
    updateReport(updatedReport);
  };

  const handleDeleteReport = (id: string) => {
    deleteReport(id);
  };

  const handleAddShare = (newShare: Omit<Share, 'id'>) => {
    addShare(newShare);
  };

  const handleDeleteShare = (id: string) => {
    deleteShare(id);
  };

  const handleAddBaptism = (newBaptism: Omit<Baptism, 'id'>) => {
    addBaptism(newBaptism);
  };

  if (!session.isAuthenticated) {
    return <Login onLogin={handleLogin} cells={cells} />;
  }

  if (session.role === 'leader' && session.cell && !session.isConfirmed) {
    return <CellConfirmation cell={session.cell} onConfirm={handleConfirmCell} onBack={handleBackToLogin} />;
  }

  return (
    <Layout
      role={session.role}
      onLogout={handleLogout}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      cellName={session.cell?.name}
      cellId={session.cell?.id}
      leaderPhoto={session.cell?.leaderPhoto}
      notifications={notifications}
      onMarkAsRead={markAsRead}
      onDeleteNotification={deleteNotification}
    >
      {session.role === 'leader' && session.cell && (
        <LeaderDashboard
          cell={session.cell}
          reports={reports}
          shares={shares}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onAddReport={handleAddReport}
          onUpdateReport={handleUpdateReport}
          onDeleteReport={handleDeleteReport}
          onNotify={addNotif}
        />
      )}
      {session.role === 'admin' && (
        <AdminDashboard
          cells={cells}
          reports={reports}
          shares={shares}
          baptisms={baptisms}
          activeTab={activeTab}
          onAddShare={handleAddShare}
          onDeleteShare={handleDeleteShare}
          onAddBaptism={handleAddBaptism}
          onDeleteReport={handleDeleteReport}
          onUpdateCell={handleUpdateCell}
          onAddCell={handleAddCell}
          onDeleteCell={handleDeleteCell}
          onNotify={addNotif}
        />
      )}
    </Layout>
  );
};

export default App;
