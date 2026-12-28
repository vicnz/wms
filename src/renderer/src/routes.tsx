import { Route } from 'react-router-dom'
//routes
import LoginPage, { loader as getLoginLoader } from './pages/Login'
import Dashboard, { loader as getDashboard } from './pages/Dashboard'
import Accounts, { loader as getAccounts } from './pages/Accounts'
import AccountSingle, { loader as getAccount } from './pages/Accounts.id'
import Concessioners, { loader as getConcessioners } from './pages/Concessioners'
import ConcessionerSingle, { loader as getConcessioner } from './pages/Concessioner.id'
import Readings, { loader as getReadings } from './pages/Readings'
import ReadingSingle, { loader as getReading } from './pages/Readings.id'
import Billing, { loader as getBillings } from './pages/Billing'
import Payment, { loader as getPayments } from './pages/Payment'
import Rates, { loader as getRates } from './pages/Rates'
import RateSingle, { loader as getRate } from './pages/Rates.id'
import Invoice, { loader as getInvoice } from './pages/Invoice'
import Reports, { loader as getReport } from './pages/Reports'
import PaymentSingle, { loader as getPayment } from './pages/Payment.id'
import PaymentMultiple, { loader as getPaymentMultiple } from './pages/Payment.Multiple'
import RegisterUser, { registerAction } from './pages/RegisterUser'
import Settings, { loader as getSettings } from './pages/Settings'
import PageNotFound from './pages/not-found'
import { Router } from '@lib/electron-router-dom'
import RootErrorBoundary from './components/error-boundary'
import InterFont from './assets/Inter.ttf'
import { UISkeleton } from './components/SkeletonView'

const font = new FontFace('Inter', `url(${InterFont})`)
font
  .load()
  .then((loadedFont) => {
    document.fonts.add(loadedFont)
    document.body.style.fontFamily = "'Inter', sans-serif"
  })
  .catch((err) => {
    console.error('Font failed to load:', err)
  })

export default function AppRouterManager() {
  return (
    <Router
      main={
        <>
          <Route errorElement={<RootErrorBoundary />}>
            <Route
              index
              element={<Dashboard />}
              loader={getDashboard}
              hydrateFallbackElement={<UISkeleton type="table" />}
            />
            <Route path="/register" element={<RegisterUser />} action={registerAction} />
            <Route
              path="/auth/login"
              element={<LoginPage />}
              loader={getLoginLoader}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/accounts"
              element={<Accounts />}
              loader={getAccounts}
              hydrateFallbackElement={<UISkeleton type="table" />}
            />
            <Route
              path="/account/:id"
              element={<AccountSingle />}
              loader={getAccount}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/concessioners"
              element={<Concessioners />}
              loader={getConcessioners}
              hydrateFallbackElement={<UISkeleton type="table" />}
            />
            <Route
              path="/concessioner/:id"
              element={<ConcessionerSingle />}
              loader={getConcessioner}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/readings"
              element={<Readings />}
              loader={getReadings}
              hydrateFallbackElement={<UISkeleton type="table" />}
            />
            <Route
              path="/reading/:id"
              element={<ReadingSingle />}
              loader={getReading}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/payments"
              element={<Payment />}
              loader={getPayments}
              hydrateFallbackElement={<UISkeleton type="table" />}
            />
            <Route
              path="/payment/:id/:bill"
              element={<PaymentSingle />}
              loader={getPayment}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/payment/multiple/:account"
              element={<PaymentMultiple />}
              loader={getPaymentMultiple}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/billings"
              element={<Billing />}
              loader={getBillings}
              hydrateFallbackElement={<UISkeleton type="table" />}
            />
            <Route
              path="/rates"
              element={<Rates />}
              loader={getRates}
              hydrateFallbackElement={<UISkeleton type="table" />}
            />
            <Route
              path="/rate/:id"
              element={<RateSingle />}
              loader={getRate}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/invoice/:reading/:account"
              element={<Invoice />}
              loader={getInvoice}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/reports"
              element={<Reports />}
              loader={getReport}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route
              path="/settings"
              element={<Settings />}
              loader={getSettings}
              hydrateFallbackElement={<UISkeleton type="cards" />}
            />
            <Route path="*" element={<PageNotFound />} />
          </Route>
        </>
      }
    />
  )
}
