import AppRoutes from './routes/AppRoutes'
import SocketManager from './components/common/SocketManager'

export default function App() {
  return (
    <>
      <SocketManager />
      <AppRoutes />
    </>
  )
}