import { useEffect } from "react";
import { supabase } from "../../../lib/supabase";
import { Navbar } from "../../../components/Navbar";

export const FinMod = () => {

    const getAccessToken = async () => {
        const {
            data: { session },
            error,
        } = await supabase.auth.getSession();

        if (error) throw error;

        return session?.access_token ?? null;
    };

    // useEffect(() => {
    //     const fetchToken = async () => {
    //         try {
    //             const access_token = await getAccessToken();
    //             console.log("Access Token:", access_token);
    //         } catch (error) {
    //             console.error("Error getting access token:", error);
    //         }
    //     };

    //     fetchToken();
    // }, []);
    useEffect(() => {
    const checkSession = async () => {
        const { data, error } = await supabase.auth.getSession();

        console.log("Session:", data.session);
        console.log("Session Error:", error);

        console.log("User:", data.session?.user);
        console.log("Access Token:", data.session?.access_token);
    };

    checkSession();
}, []);
    return (
        <>
            <Navbar />
            <div className="flex flex-col justify-center items-center">
                <h1>FINMOD</h1>
            </div>
        </>
    );
};