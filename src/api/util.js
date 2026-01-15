import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { storage } from "api/firebase";
import { Audio } from 'expo-av';
import moment from "moment";

export async function isAudioPermitted()
{
  const res = await Audio.getPermissionsAsync();
  if(res?.canAskAgain)
  {
    const out = await Audio.requestPermissionsAsync();
    return out?.granted;
  }
  return res?.granted;
}

export async function uploadImage(image, user_id, folder_name = 'pics')
{
    if(!image || !folder_name)
    {
        console.log("uploadImage: image is null.");
        return;
    }
    if(!user_id)
    {
        console.log("uploadImage: invalid user id.");
        return;
    }
    const folder = `${folder_name}/${user_id ? `${user_id}/` : ''}`;
    const filename = image.substring(image.lastIndexOf('/') + 1);

    console.log("-> uploadImage: Uploading image " + filename);

    const blob = await new Promise((resolve, reject) =>
    {
        const xhr = new XMLHttpRequest();
        xhr.onload = function() {
            resolve(xhr.response);
        };
        xhr.onerror = function() {
            reject(new TypeError('Network request failed'));
        };
        xhr.responseType = 'blob';
        xhr.open('GET', image, true);
        xhr.send(null);
    });

    const metadata = {
        contentType: 'image/jpeg'
    };

    try
    {
        const storageRef = ref(storage, `${folder}${filename}`);
        await uploadBytesResumable(storageRef, blob, metadata);
        return await getDownloadURL(storageRef);
    }
    catch(e)
    {
        console.log("uploadImage:", e);
    }
}

export async function deleteImage(url)
{
  if(url?.slice(0, 4) !== 'http')
  {
    console.log("deleteImage: invalid url", url);
    return;
  }
  try
  {
    await deleteObject(ref(storage, url));
    console.log("-> Deletion done:", url);
  }
  catch(e)
  {
    console.log("deleteImage:", e);
  }
}

function getMenuName(url)
{
    const tmp = url?.toLowerCase()?.split('?');
    return tmp?.length ? tmp[0] : '';
}

export function isMenuTypeImg(url)
{
    const name = getMenuName(url);
    if(name?.length)
        return name?.endsWith('.jpg') || name?.endsWith('.jpeg') || name?.endsWith('.png');
}

export function isMenuTypePdf(url)
{
    const name = getMenuName(url);
    if(name?.length)
        return name?.endsWith('.pdf');
}

export function formatDateText(date)
{
    if(!date)
        return;
    return moment(new Date(date)).format('ddd, MMM D').toString();
}

export function formatDate(date)
{
    if(!date)
        return '';
    return `${date.getMonth()+1}/${date.getDate()}/${date.getFullYear()}`;
}

export function formatTime(time)
{
    if(!time)
        return '';
    return `${time.getHours()}:${time.getMinutes()}`;
}

export function toDate(d)
{
    if(!d)
        return null;
    return new Date(d?.seconds * 1000);
}

// {label: 'American Samoa', value: 'AS'},
// {label: 'Guam', value: 'GU'},
// {label: 'Northern Mariana Islands', value: 'MP'},
// {label: 'Puerto Rico', value: 'PR'},
// {label: 'Trust Territories', value: 'TT'},
// {label: 'Virgin Islands', value: 'VI'},
export const STATES = [
    {value: 'Alabama', label: 'AL'},
    {value: 'Alaska', label: 'AK'},
    {value: 'Arizona', label: 'AZ'},
    {value: 'Arkansas', label: 'AR'},
    {value: 'California', label: 'CA'},
    {value: 'Colorado', label: 'CO'},
    {value: 'Connecticut', label: 'CT'},
    {value: 'Delaware', label: 'DE'},
    {value: 'District of Columbia', label: 'DC'},
    {value: 'Florida', label: 'FL'},
    {value: 'Georgia', label: 'GA'},
    {value: 'Hawaii', label: 'HI'},
    {value: 'Idaho', label: 'ID'},
    {value: 'Illinois', label: 'IL'},
    {value: 'Indiana', label: 'IN'},
    {value: 'Iowa', label: 'IA'},
    {value: 'Kansas', label: 'KS'},
    {value: 'Kentucky', label: 'KY'},
    {value: 'Louisiana', label: 'LA'},
    {value: 'Maine', label: 'ME'},
    {value: 'Maryland', label: 'MD'},
    {value: 'Massachusetts', label: 'MA'},
    {value: 'Michigan', label: 'MI'},
    {value: 'Minnesota', label: 'MN'},
    {value: 'Mississippi', label: 'MS'},
    {value: 'Missouri', label: 'MO'},
    {value: 'Montana', label: 'MT'},
    {value: 'Nebraska', label: 'NE'},
    {value: 'Nevada', label: 'NV'},
    {value: 'New Hampshire', label: 'NH'},
    {value: 'New Jersey', label: 'NJ'},
    {value: 'New Mexico', label: 'NM'},
    {value: 'New York', label: 'NY'},
    {value: 'North Carolina', label: 'NC'},
    {value: 'North Dakota', label: 'ND'},
    {value: 'Ohio', label: 'OH'},
    {value: 'Oklahoma', label: 'OK'},
    {value: 'Oregon', label: 'OR'},
    {value: 'Pennsylvania', label: 'PA'},
    {value: 'Rhode Island', label: 'RI'},
    {value: 'South Carolina', label: 'SC'},
    {value: 'South Dakota', label: 'SD'},
    {value: 'Tennessee', label: 'TN'},
    {value: 'Texas', label: 'TX'},
    {value: 'Utah', label: 'UT'},
    {value: 'Vermont', label: 'VT'},
    {value: 'Virginia', label: 'VA'},
    {value: 'Washington', label: 'WA'},
    {value: 'West Virginia', label: 'WV'},
    {value: 'Wisconsin', label: 'WI'},
    {value: 'Wyoming', label: 'WY'},
];