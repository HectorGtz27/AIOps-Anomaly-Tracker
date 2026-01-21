import { Routes, Route, Navigate } from "react-router-dom"
import Dashboard from "@/pages/Dashboard";
import Incidents from "@/pages/Incidents";
import Configuration from "@/pages/Configuration";
import PostMortem from "@/pages/PostMortem";
import { FolderOpen, CircleAlert, Settings, LayoutDashboard } from "lucide-react"
import { useUserRoles } from "@/hooks/useUserRoles"
import PostMortemForm from "@/components/postMortem/PostMortemForm";

const routesConfig = [
  { 
    path: '/', 
    component: Dashboard, 
    icon: LayoutDashboard, 
    title: "Dashboard" 
  },

  { 
    path: '/incidents', 
    component: Incidents, 
    icon: CircleAlert, 
    title: "Incidents" 
  },
  { 
    path: '/post-mortem', 
    component: PostMortem, 
    icon: FolderOpen, 
    title: "Post-Mortem" 
  },

  {
    path: '/post-mortem/create',
    component: PostMortemForm,
    icon: FolderOpen,
    title: "Create Post-Mortem",
    hidden: true
  },
  { 
    path: '/configuration', 
    component: Configuration, 
    icon: Settings, 
    title: "Configuration",
    requiredRoleId: 1 // Only administrator (role_id = 1) can access
  }
];

// Protected route component for Configuration
function ProtectedConfiguration() {
  const { hasRoleId, loading } = useUserRoles();
  
  // Wait for profile to load before checking role
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
        </div>
      </div>
    );
  }
  
  // Only redirect if profile is loaded and user doesn't have role_id 1
  if (!hasRoleId(1)) {
    return <Navigate to="/" replace />;
  }
  
  return <Configuration />;
}

function AppRoutes() {
  return (
    <Routes>
      {
        routesConfig.map((route) => {
          // If route requires role_id 1, use protected component
          if (route.path === '/configuration' && route.requiredRoleId === 1) {
            return (
              <Route 
                key={route.path}
                element={<ProtectedConfiguration />} 
                path={route.path} 
              />
            );
          }
          
          return (
            <Route 
              key={route.path}
              element={<route.component/>} 
              path={route.path} 
            />
          );
        })
      }
      <Route element={<Dashboard/>} path="*"/>
    </Routes>
  )
}

export {AppRoutes, routesConfig}