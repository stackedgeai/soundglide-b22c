import { doc, getDoc } from "firebase/firestore";
import { companies, firestore, getCompanyRequests } from "api/firebase";
import { DB } from "utils/global";

export async function getCompany(id)
{
    if(!id)
    {
        console.log("getCompany: invalid id");
        return;
    }
    id = id?.toString();
    if(getCompanyRequests[id])
    {
        console.debug("getCompany: waiting for outstanding request for " + id);
        return await getCompanyRequests[id];
    }
    if(companies[id])
    {
        console.debug(`getCompany: retrieving ${id} from cache`);
        return companies[id];
    }

    getCompanyRequests[id] = new Promise((resolve, reject) =>
    {
        getDoc(doc(firestore, DB.companies, id)).then(data =>
        {
            if(data?.exists())
            {
                const out = data?.data();
                companies[id] = out;
                resolve(out);
            }
            else
            {
                resolve(null);
            }
        }).finally(() =>
        {
            delete getCompanyRequests[id];
            getCompanyRequests[id] = null;
        });
    });
    return await getCompanyRequests[id];
}
