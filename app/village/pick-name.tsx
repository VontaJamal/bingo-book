import { useAccount } from "../account";
import { NameForm } from "../profile/name-form";

/** Someone's name, right here. Whether people can find them is asked after it. */
export function PickName() {
  const { name } = useAccount();
  // People see this name, so a last name from Google or Apple isn't suggested.
  const [suggested = ""] = name.trim().split(/\s+/);
  return (
    <NameForm name={suggested}>
      <p>Use any name you want. You also get an ID to give your friends.</p>
    </NameForm>
  );
}
