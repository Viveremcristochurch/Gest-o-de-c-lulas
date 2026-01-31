import { useState, useEffect } from 'react';
import { UserRole, Cell } from '../../types';
import { ADMIN_PASSWORD } from '../../constants';

interface AuthSession {
    role: UserRole;
    cell: Cell | null;
    isAuthenticated: boolean;
    isConfirmed: boolean;
}

const SESSION_KEY = 'viver_em_cristo_session';

export const useAuth = () => {
    const [session, setSession] = useState<AuthSession>(() => {
        // Try to load session from localStorage
        const stored = localStorage.getItem(SESSION_KEY);
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch {
                return {
                    role: null,
                    cell: null,
                    isAuthenticated: false,
                    isConfirmed: false,
                };
            }
        }
        return {
            role: null,
            cell: null,
            isAuthenticated: false,
            isConfirmed: false,
        };
    });

    // Save session to localStorage whenever it changes
    useEffect(() => {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }, [session]);

    const login = (role: UserRole, cell: Cell | null, password?: string) => {
        // Validate admin password
        if (role === 'admin' && password !== ADMIN_PASSWORD) {
            throw new Error('Senha incorreta');
        }

        setSession({
            role,
            cell,
            isAuthenticated: true,
            isConfirmed: role === 'admin', // Admin is auto-confirmed
        });
    };

    const confirmCell = () => {
        setSession(prev => ({ ...prev, isConfirmed: true }));
    };

    const logout = () => {
        setSession({
            role: null,
            cell: null,
            isAuthenticated: false,
            isConfirmed: false,
        });
        localStorage.removeItem(SESSION_KEY);
    };

    const updateCell = (updatedCell: Cell) => {
        if (session.cell?.id === updatedCell.id) {
            setSession(prev => ({ ...prev, cell: updatedCell }));
        }
    };

    return {
        session,
        login,
        confirmCell,
        logout,
        updateCell,
    };
};
