import logo from '@/assets/Softtek_.svg'
import { routesConfig } from "@/routes/Routes"
import { Link } from "react-router-dom"
import { useAuth } from "@/contexts/AuthContext"
import { useUserRoles } from "@/hooks/useUserRoles"
import { LogOut, User } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar"

export function AppSidebar() {
  const { user, signOut } = useAuth();
  const { hasRoleId } = useUserRoles();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  // Filter routes based on user role
  const visibleRoutes = routesConfig.filter(route => {
    // If route requires a specific role_id, check if user has it
    if (route.requiredRoleId !== undefined) {
      return hasRoleId(route.requiredRoleId);
    }
    // Otherwise, route is visible to everyone
    return true;
  });

  return (
    <Sidebar>
      <SidebarContent>
        <SidebarGroup>
          <img src={logo} alt="Softtek Logo" className="h-24 mx-auto"/>
          <SidebarGroupLabel className="font-bold">CONTENIDOS</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleRoutes
                .filter((item) => !item.hidden) // 👈 hides "Create Post-Mortem"
                .map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      <Link to={item.path}>
                        <item.icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton className="flex items-center space-x-2">
                  <User className="h-4 w-4" />
                  <span className="truncate">{user?.email || 'User'}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={handleSignOut} className="text-red-600 hover:text-red-700">
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  )
}