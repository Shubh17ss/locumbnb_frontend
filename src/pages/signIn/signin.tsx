import { SignIn } from '@clerk/clerk-react'

const signin = () => {
  localStorage.setItem("ClickedSignIn","true");
  return (
    <div style={{ width: '100%', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <SignIn
        signUpUrl='/signup'
      />
    </div>
  )
}

export default signin
