import Image from "next/image";
import Link from "next/link";
import { notFound  } from "next/navigation";
export const metadata = {
    title: 'Courses',
    description: 'KnowledgeWave example Courses.',
}
const Courseex = ({ params }) => {
    // function capitalizeFirstLetter(string) {
    //     return string.charAt(0).toUpperCase() + string.slice(1);
    // }
    if (!((params.slug == 'Business') || (params.slug == 'Art-and-Culture') || (params.slug == 'Personal-Development') || (params.slug == 'Sales-and-Marketing') || (params.slug == 'Design') || (params.slug == 'Computer-Science') || (params.slug == 'Data-Science'))) {
        return notFound();
    }
    metadata.title = (params.slug).replace(/-/g, " ") + " Courses";
    metadata.description = "KnowledgeWave " + (params.slug).replace(/-/g, " ") + " Course.";
    return (
        <section>
            hi from {(params.slug).replace(/-/g, " ")}
        </section>
    );
}

export default Courseex;