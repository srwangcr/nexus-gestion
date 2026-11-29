import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../hooks/useAuth';
import './Dashboard.css';

const Dashboard = () => {
  const { isAuthenticated } = useAuth();
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalSuppliers: 0,
    pendingOrders: 0
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(isAuthenticated);
  const [error, setError] = useState('');

  useEffect(() => {
    // Las rutas /orders y /suppliers del backend requieren token.
    if (!isAuthenticated) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    const loadDashboardData = async () => {
      try {
        setLoading(true);
        setError('');

        const [ordersRes, suppliersRes] = await Promise.all([
          api.get('/orders?limit=100'),
          api.get('/suppliers?limit=100'),
        ]);

        if (cancelled) return;

        const orders = ordersRes.orders || [];
        const suppliers = suppliersRes.suppliers || [];

        setStats({
          totalOrders: ordersRes.total ?? orders.length,
          totalSuppliers: suppliersRes.total ?? suppliers.length,
          pendingOrders: orders.filter((order) => order.status === 'pendiente').length
        });
        setRecentOrders(orders.slice(0, 5));
      } catch (err) {
        if (!cancelled) {
          console.error('Error cargando dashboard:', err);
          setError(err.message || 'No se pudieron cargar los datos del dashboard');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  if (loading) return <div className="loading">Cargando dashboard...</div>;

  return (
    <div className="dashboard-container">
      <h1>Dashboard</h1>
      <p>Bienvenido al panel de control</p>

      {!isAuthenticated ? (
        <div className="dashboard-login">
          <p>Inicia sesión para ver tus órdenes y proveedores.</p>
          <Link to="/login" className="btn-primary">Iniciar sesión</Link>
        </div>
      ) : (
        <>
          {error && (
            <div className="error-message">
              {error} <Link to="/login">Vuelve a iniciar sesión</Link>
            </div>
          )}

          <div className="dashboard-stats">
            <div className="stat-card">
              <h3>Órdenes</h3>
              <p className="stat-number">{stats.totalOrders}</p>
              <span>Total de órdenes</span>
            </div>
            <div className="stat-card">
              <h3>Proveedores</h3>
              <p className="stat-number">{stats.totalSuppliers}</p>
              <span>Proveedores activos</span>
            </div>
            <div className="stat-card">
              <h3>Pendientes</h3>
              <p className="stat-number">{stats.pendingOrders}</p>
              <span>Órdenes pendientes</span>
            </div>
          </div>

          <div className="dashboard-recent">
            <h2>Actividad Reciente</h2>
            <div className="activity-list">
              {recentOrders.length === 0 ? (
                <p className="no-activity">No hay actividad reciente</p>
              ) : (
                recentOrders.map((order) => (
                  <div key={order.id} className="activity-item">
                    <span className="activity-name">{order.name}</span>
                    <span className="activity-status">{order.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
