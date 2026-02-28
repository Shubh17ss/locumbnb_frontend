import { SignUp } from '@clerk/clerk-react'

const signUp = () => {
  return (
    <div style={{ width: '100%', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <SignUp
        signInUrl='signin'
        forceRedirectUrl='/signup-redirect-handler'
      />
    </div>
  )
}

export default signUp
