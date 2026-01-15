import { arrayRemove, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
import { getAuthUID } from "api/auth";
import { DB } from "utils/global";
import { firestore } from "api/firebase";

export function newCardId()
{
  return doc(collection(firestore, DB.cards))?.id;
}

export async function createCard(data, update = false)
{
    if(!data?.id)
      return;
    const ref = doc(firestore, DB.cards, data?.id);
    try
    {
      console.log(`${update ? 'Updating' : 'Creating'} card with id: ${data?.id}`)
      if(update)
        await updateDoc(ref, data);
      else
        await setDoc(ref, data);
    }
    catch(e)
    {
      console.log(e);
    }
    return data;
}

export async function deleteCard(id)
{
  if(!id)
  {
    console.log("deleteCard: Invalid card id provided.");
    return;
  }
  id = id.toString();

  try
  {
    await deleteDoc(doc(firestore, DB.cards, id));
  } catch(e)
  {
    console.log(e);
  }
}

export async function getCard(id)
{
  if(!id)
  {
    console.log("getCard: Invalid card id provided.");
    return;
  }
  id = id.toString();

  const data = await getDoc(doc(firestore, DB.cards, id));
  return data?.exists() ? data.data() : null;
}

export async function getCardsByBusiness(business_id)
{
  if(!business_id?.length)
  {
    console.log("getCardsByBusiness: Invalid business id provided.");
    return;
  }
  const q = await query(
    collection(firestore, DB.cards),
    where("business_id", "==", business_id)
  );
  const snapshot = await getDocs(q);
  const cards = snapshot?.docs?.map(doc => doc?.data());
  return cards || [];
}

export async function getRegisteredCards(type = '')
{
  const id = getAuthUID();
  if(!id?.length)
  {
    console.log("getRegisteredCards: Invalid user id.");
    return;
  }
  var q = await query(
    collection(firestore, DB.cards),
    where("registered_users", "array-contains", id)
  );
  if(type?.length)
  {
    q = await query(
      collection(firestore, DB.cards),
      where("type", "==", type),
      where("registered_users", "array-contains", id)
    );
  }
  const snapshot = await getDocs(q);
  const cards = snapshot?.docs?.map(doc => doc?.data());
  return cards || [];
}

export async function registerToCard(card_id)
{
    const user_id = getAuthUID();
    if(!card_id?.length || !user_id?.length)
    {
        console.log("registerToCard: invalid id provided");
        return;
    }
    const ref = doc(firestore, DB.cards, card_id);
    try
    {
        await updateDoc(ref, {
            registered_users: arrayUnion(user_id)
        });
    }
    catch(e)
    {
        console.log(e);
    }
}

export async function unregisterFromCard(card_id)
{
    const user_id = getAuthUID();
    if(!card_id?.length || !user_id?.length)
    {
        console.log("unregisterFromCard: invalid id provided");
        return;
    }
    const ref = doc(firestore, DB.cards, card_id);
    try
    {
        await updateDoc(ref, {
            registered_users: arrayRemove(user_id)
        });
    }
    catch(e)
    {
        console.log(e);
    }
}