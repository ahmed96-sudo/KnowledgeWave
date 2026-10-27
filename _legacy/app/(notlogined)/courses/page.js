import Artandculture from "@/app/_components/Artandculture"
import Business from "@/app/_components/Business"
import ComputerScience from "@/app/_components/ComputerScience"
import DataScience from "@/app/_components/DataScience"
import Design from "@/app/_components/Design"
import JoinForFree from "@/app/_components/JoinForFree"
import PersonalDevelopment from "@/app/_components/PersonalDevelopment"
import PopularCourses from "@/app/_components/PopularCourses"
import SalesandMarketing from "@/app/_components/SalesandMarketing"
import SearchBar from "@/app/_components/SearchBar"
import TopRatedCourses from "@/app/_components/TopRatedCourses"
export const metadata = {
    title: 'Courses',
    description: 'KnowledgeWave Courses catalogue.',
}
export default function Home() {
    return (
    <main>
        <hr/>
        <SearchBar />
        <PopularCourses />
        <Business />
        <Artandculture />
        <PersonalDevelopment />
        <SalesandMarketing />
        <Design />
        <ComputerScience />
        <DataScience />
        <TopRatedCourses />
        <JoinForFree />
    </main>
    )
}