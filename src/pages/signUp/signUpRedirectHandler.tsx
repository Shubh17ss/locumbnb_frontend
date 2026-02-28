import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';

const signUpRedirectHandler =() => {
    const { isLoaded, isSignedIn, getToken } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const provisionUser = async () => {
            if (!isLoaded || !isSignedIn) return;

            const token = await getToken();

            await fetch("http://localhost:5000/api/users/register", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            navigate("/dashboard");
        };

        provisionUser();
    }, [isLoaded, isSignedIn]);

    return <div>Setting up your account...</div>;
}

export default signUpRedirectHandler
