import { ResourcesClient } from "@/components/resources/ResourcesClient";
import { HandTitle } from "@/components/ui/HandTitle";

export default function Page() {
  return (<div><HandTitle className="text-5xl">Resources</HandTitle><ResourcesClient /></div>);
}
