import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useLayoutEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import { AccountPage } from '@/pages/AccountPage'
import { ConsentPage } from '@/pages/ConsentPage'
import { HomePage } from '@/pages/HomePage'
import { JoinPage } from '@/pages/JoinPage'
import { SharedRecipePage } from '@/pages/SharedRecipePage'
import { ShoppingListPage } from '@/pages/ShoppingListPage'
import { SignInPage } from '@/pages/SignInPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/sign-in" element={<SignInPage />} />
      <Route path="/account" element={<AccountPage />} />
      <Route path="/join" element={<JoinPage />} />
      <Route path="/consent" element={<ConsentPage />} />
      <Route path="/list/:listId" element={<ShoppingListPage />} />
      <Route path="/r/:recipeId" element={<SharedRecipePage />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  )
}

const queryClient = new QueryClient()

/**
 * Every new page opens at its top. The browser keeps the scroll position on in-app navigation
 * (e.g. signing out from the bottom of the account page landed at the bottom of the home page).
 */
function ScrollToTop() {
  const { pathname } = useLocation()
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ScrollToTop />
        <AppRoutes />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
