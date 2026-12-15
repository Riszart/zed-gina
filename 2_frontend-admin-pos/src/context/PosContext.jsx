import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext';

const PosContext = createContext(null);

export function PosProvider({ children }) {
  const { user } = useAuth();
  const [turnoActivo, setTurnoActivo] = useState(null);
  const [productos, setProductos] = useState([]);
  const [unidades, setUnidades] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pedidosWeb, setPedidosWeb] = useState([]);
  const [empresa, setEmpresa] = useState(null);

  const cargarDatosPos = useCallback(async () => {
    if (!user) return;
    try {
      const [turnoRes, prodRes, unidRes, cliRes, webRes, cfgRes] = await Promise.all([
        apiRequest('/turnos/actual'),
        apiRequest('/productos'),
        apiRequest('/unidades-categorias'),
        apiRequest('/fiados/clientes'),
        apiRequest('/web/pedidos'),
        apiRequest('/web/configuracion'),
      ]);
      setTurnoActivo(turnoRes.data);
      setProductos(prodRes.data || []);
      setUnidades(unidRes.data || []);
      setClientes(cliRes.data || []);
      setPedidosWeb(webRes.data || []);
      setEmpresa(cfgRes.data?.empresa || null);
    } catch {
      // handled per page
    }
  }, [user]);

  useEffect(() => {
    cargarDatosPos();
  }, [cargarDatosPos]);

  return (
    <PosContext.Provider
      value={{
        turnoActivo,
        setTurnoActivo,
        productos,
        unidades,
        clientes,
        pedidosWeb,
        empresa,
        cargarDatosPos,
      }}
    >
      {children}
    </PosContext.Provider>
  );
}

export function usePos() {
  return useContext(PosContext);
}
