import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom';
import { SignedIn, SignedOut, SignOutButton, useUser, useAuth, useClerk } from '@clerk/clerk-react';

const navbar = () => {

    type UserRole = 'physician' | 'facility' | 'vendor' | 'crna' | 'home';
    const { user } = useUser();
    const { getToken } = useAuth();
    const { signOut } = useClerk();
    const [currentSlide, setCurrentSlide] = useState(0);
    const [activeTab, setActiveTab] = useState<UserRole>('home');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [userName, setUserName] = useState(user ? user.firstName || user.emailAddresses[0].emailAddress : 'User');
    const [userRole, setUserRole] = useState('');
    const [showProfileDropdown, setShowProfileDropdown] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (user) {
            setIsLoggedIn(true);
            setUserName(user.firstName || user.emailAddresses[0].emailAddress);
            //fetch user role from backend
            const getUserRole = async () => {
                const token = await getToken();
                const response = await fetch('http://localhost:5000/api/users/getUserRole', {
                    method: 'GET',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                });
                if (response.status === 200) {
                    const res = await response.json();
                    setUserRole(res.role);
                    localStorage.setItem("user",JSON.stringify({'userRole':res.role}));
                }
                else {
                    setUserRole('USER');
                }
            }
            if(localStorage.getItem("user")===null){
                console.log('API function called');
                getUserRole();
            }
            else{
                const userDataString = localStorage.getItem("user") ?? '{"userRole":"user"}';
                const userRoleObject = JSON.parse(userDataString);
                setUserRole(userRoleObject.userRole);
            }
        }
        else {
            setUserName('USER');
        }
    }, [user]);
    
    const handleTabClick = (role: UserRole) => {
        setActiveTab(role);
        // Navigate to the appropriate page based on role
        switch (role) {
            case 'physician':
                navigate('/for-physicians');
                break;
            case 'facility':
                navigate('/for-facilities');
                break;
            case 'vendor':
                navigate('/optional-services');
                break;
            case 'crna':
                navigate('/for-physicians'); // CRNAs use the same page as physicians
                break;
        }
    };
    const getSignupLink = (role: UserRole) => `/signup`;
    const getLoginLink = (role: UserRole) => `/signin`;
    
    const handleGoToDashboard = () => {
        setShowProfileDropdown(false);
        if (userRole === 'facility') {
            navigate('/facility-dashboard');
        } else {
            navigate('/physician-dashboard');
        }
    };

    const handleSignOut = () => {
        localStorage.removeItem("user");
        localStorage.removeItem("ClickedSignIn");
        signOut();
    }

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm transition-all duration-300 border-b border-gray-100">
            <div className="w-full px-6 py-4">
                <div className="flex items-center justify-between max-w-7xl mx-auto">
                    <Link to="/" className="flex items-center">
                        <img src="https://public.readdy.ai/ai/img_res/21f47418-dbfd-45ca-9905-fafb6edcc45d.png" alt="LOCUM BNB" className="h-10" />
                    </Link>

                    {/* Role Tabs - Desktop */}
                    <div className="hidden lg:flex items-center bg-gray-100 rounded-full p-1">
                        <Link
                            to="/"
                            className={`px-5 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'home' ? 'bg-teal-600 text-white' : 'text-gray-600 hover:text-teal-600'
                                }`}
                        >
                            Home
                        </Link>
                        <Link
                            to="/for-physicians"
                            onClick={() => handleTabClick('physician')}
                            className={`px-5 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'physician' ? 'bg-teal-600 text-white' : 'text-gray-600 hover:text-teal-600'
                                }`}
                        >
                            Physician
                        </Link>
                        <Link
                            to="/for-facilities"
                            onClick={() => handleTabClick('facility')}
                            className={`px-5 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'facility' ? 'bg-teal-600 text-white' : 'text-gray-600 hover:text-teal-600'
                                }`}
                        >
                            Facility
                        </Link>
                        <Link
                            to="/optional-services"
                            onClick={() => handleTabClick('vendor')}
                            className={`px-5 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'vendor' ? 'bg-teal-600 text-white' : 'text-gray-600 hover:text-teal-600'
                                }`}
                        >
                            Third-Party Vendor
                        </Link>
                        <Link
                            to="/for-physicians"
                            onClick={() => handleTabClick('crna')}
                            className={`px-5 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'crna' ? 'bg-teal-600 text-white' : 'text-gray-600 hover:text-teal-600'
                                }`}
                        >
                            CRNA / Advanced Provider
                        </Link>
                    </div>

                    <div className="flex items-center space-x-4">
                        <SignedIn>
                            <div className="relative">
                                <button
                                    onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                                >
                                    <div className="w-8 h-8 bg-teal-600 rounded-full flex items-center justify-center text-white font-semibold">
                                        {userName.charAt(0).toUpperCase()}
                                    </div>
                                    <span>{userName}</span>
                                    <i className={`ri-arrow-down-s-line transition-transform ${showProfileDropdown ? 'rotate-180' : ''}`}></i>
                                </button>

                                {showProfileDropdown && (
                                    <>
                                        {/* Backdrop to close dropdown when clicking outside */}
                                        <div
                                            className="fixed inset-0 z-10"
                                            onClick={() => setShowProfileDropdown(false)}
                                        ></div>

                                        {/* Dropdown menu */}
                                        <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-20">
                                            <div className="px-4 py-2 border-b border-gray-100">
                                                <p className="text-sm font-semibold text-gray-900">{userName}</p>
                                                <p className="text-xs text-gray-500 capitalize">{userRole || 'User'}</p>
                                            </div>

                                            <button
                                                onClick={handleGoToDashboard}
                                                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                            >
                                                <i className="ri-dashboard-line"></i>
                                                Dashboard
                                            </button>

                                            <button
                                                onClick={() => {
                                                    setShowProfileDropdown(false);
                                                    navigate('/profile-completion');
                                                }}
                                                className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                                            >
                                                <i className="ri-user-settings-line"></i>
                                                Profile Settings
                                            </button>

                                            <div className="border-t border-gray-100 my-1"></div>
                                            <button
                                                onClick={handleSignOut}
                                                className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                                            >
                                                <i className="ri-logout-box-line"></i>
                                                Log Out
                                            </button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </SignedIn>
                        <SignedOut>
                            <Link to={getLoginLink(activeTab)} className="text-teal-600 hover:text-teal-700 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer">Sign In</Link>
                            <Link to={getSignupLink(activeTab)} className="bg-teal-600 text-white px-6 py-2.5 rounded-lg hover:bg-teal-700 transition-colors text-sm font-medium whitespace-nowrap cursor-pointer">Sign Up</Link>

                        </SignedOut>
                    </div>
                </div>
            </div>

            {/* Role Tabs - Mobile */}
            <div className="lg:hidden px-4 pb-3 overflow-x-auto">
                <div className="flex items-center bg-gray-100 rounded-full p-1 w-max">
                    <Link
                        to="/"
                        className="px-4 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer text-gray-600"
                    >
                        Home
                    </Link>
                    <Link
                        to="/for-physicians"
                        onClick={() => handleTabClick('physician')}
                        className={`px-4 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'physician' ? 'bg-teal-600 text-white' : 'text-gray-600'
                            }`}
                    >
                        Physician
                    </Link>
                    <Link
                        to="/for-facilities"
                        onClick={() => handleTabClick('facility')}
                        className={`px-4 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'facility' ? 'bg-teal-600 text-white' : 'text-gray-600'
                            }`}
                    >
                        Facility
                    </Link>
                    <Link
                        to="/optional-services"
                        onClick={() => handleTabClick('vendor')}
                        className={`px-4 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'vendor' ? 'bg-teal-600 text-white' : 'text-gray-600'
                            }`}
                    >
                        Vendor
                    </Link>
                    <Link
                        to="/for-physicians"
                        onClick={() => handleTabClick('crna')}
                        className={`px-4 py-2 rounded-full text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${activeTab === 'crna' ? 'bg-teal-600 text-white' : 'text-gray-600'
                            }`}
                    >
                        CRNA
                    </Link>
                </div>
            </div>
        </nav >
    )
}

export default navbar
