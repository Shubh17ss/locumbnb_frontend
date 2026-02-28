import { lazy } from 'react';
import { RouteObject } from 'react-router-dom';
const HomePage = lazy(() => import('../pages/landingPage/page'));
const SignInPage = lazy(() => import('../pages/signIn/signin'));
const SignUpPage=lazy(()=>import('../pages/signUp/signUp'));
const SignUpRedirectHandler=lazy(()=>import('../pages/signUp/signUpRedirectHandler'));
const PhysicianProfile=lazy(()=>import('../pages/physician/physicianProfile'));

const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path:'/signin',
    element: <SignInPage />,
  },
  {
    path:'/signup',
    element:<SignUpPage/>
  },
  {
    path:'/signup-redirect-handler',
    element:<SignUpRedirectHandler/>
  },
  {
    path:'/physician/profile',
    element:<PhysicianProfile/>
  }

];

export default routes;