import { storeToken,getToken } from './tokens.js';
async function checkAuth() {
    const token = await getToken();
    console.log("testing token",token)
    try {
      const response = await fetch('/api/authenticateToken', {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    
      if (!response.ok) {
        if (window.location.pathname !== "/login" && window.location.pathname !== "/signup") window.location.href = "/login?invalid=true";
          return 
      }
      if (response.status === 204) {
        return console.log('Authentication successful');
      } else {
        const data = await response.json();
        storeToken(data.accessToken);
        console.log("new stored successfully");
      }
    } catch (error) {
      console.log('Invalid response');
      console.error(error);
      // Redirect to the login page if unauthorized
      // window.location.href = '/login';
    }
}

export {
    checkAuth
}
